import {
  ActivityIndicator,
  BackHandler,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import React, {useEffect, useMemo, useState} from 'react';
import {Layout} from '../Layout';
import {DottedDivider, SecondaryHeader} from '../../Components';
import {fonts} from '../../utils/fonts';
import {useAuthToken, useBusiness, useUser} from '../../Contexts/AuthContext';
import {useNavigation, useRoute} from '@react-navigation/native';
import {invoiceService} from '../../Services/InvoiceService';
import {API_URL} from '../../utils/config';
import {icon, font, gap, margin, padding, isTabletDevice} from '../../utils/responsive';
import {
  calculateInvoiceData,
  formatDate,
  formatTime12Hour,
  normalizeInvoiceItemsTaxType,
} from '../../utils/helper';
import {colors} from '../../utils/colors';
import {stateService} from '../../Services/StateService';

function convertTo12Hour(datetime) {
  const date = new Date(datetime.replace(' ', 'T'));

  let hours = date.getHours();
  const minutes = date.getMinutes();

  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 becomes 12

  const mins = minutes < 10 ? '0' + minutes : minutes;

  return `${hours}:${mins} ${ampm}`;
}

const getInvoiceCustomerDetails = invoiceData => {
  const record =
    invoiceData?.invoice ||
    invoiceData?.data?.invoice ||
    invoiceData?.data ||
    invoiceData;
  const nestedCustomer =
    record?.customer ||
    invoiceData?.customer ||
    invoiceData?.data?.customer;
  if (nestedCustomer) {
    const customer = {
      type: nestedCustomer.type || record?.supplyType || invoiceData?.supplyType,
      gstin: nestedCustomer.gstin || nestedCustomer.customerGstin,
      companyName:
        nestedCustomer.companyName ||
        nestedCustomer.name ||
        nestedCustomer.customerName,
      address: nestedCustomer.address || nestedCustomer.customerAddress,
      stateId: nestedCustomer.stateId || nestedCustomer.customerStateId,
      stateName:
        nestedCustomer.stateName ||
        nestedCustomer.state?.name ||
        nestedCustomer.customerStateName,
    };
    return [
      customer.gstin,
      customer.companyName,
      customer.address,
      customer.stateId,
      customer.stateName,
    ].some(Boolean)
      ? customer
      : null;
  }

  if (record?.supplyType?.toUpperCase() !== 'B2B') return null;
  const customer = {
    type: 'B2B',
    gstin: record?.customerGstin,
    companyName: record?.customerName,
    address: record?.customerAddress,
    stateId: record?.customerStateId,
    stateName: record?.customerStateName,
  };
  return [
    customer.gstin,
    customer.companyName,
    customer.address,
    customer.stateId,
    customer.stateName,
  ].some(Boolean)
    ? customer
    : null;
};

const InvoiceDetails = () => {
  // ROUTE - NAVIGATION
  const navigation = useNavigation();
  const route = useRoute();
  const {invoice} = route.params;
  const token = useAuthToken();
  const business = useBusiness();
  const isCancelled = invoice?.status?.toLowerCase() === 'canceled';

  useEffect(() => {
    const backAction = () => {
      navigation.reset({
        index: 0,
        routes: [{name: 'Home'}],
      });
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, [navigation]);

  const _userName = useUser('name');
  const userName = _userName || business?.name;
  console.log("business", business);

  // STATE VARIABLES
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [gstList, setGstList] = useState([]);
  const [groupedGstList, setGroupedGstList] = useState([]);
  const [totalQuantity, setTotalQuantity] = useState(0);
  const [subTotalAmount, setSubTotalAmount] = useState(0);
  const [breakdownTotalAmount, setBreakdownTotalAmount] = useState(0);
  const [roundOffAmount, setRoundOffAmount] = useState(0);
  const [fetchedBusinessName, setFetchedBusinessName] = useState(
    invoice?.businessName || '',
  );
  const [fetchedUserPhone, setFetchedUserPhone] = useState(
    invoice?.userPhone || '',
  );
  const [invoiceCustomer, setInvoiceCustomer] = useState(
    () => getInvoiceCustomerDetails(invoice),
  );
  const [states, setStates] = useState([]);

  useEffect(() => {
    let isMounted = true;
    stateService.getStates(token).then(response => {
      if (isMounted && response?.status && Array.isArray(response.data)) {
        setStates(response.data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [token]);

  // LOADING STATE
  const [isLoading, setIsLoading] = useState(true);

  const {width} = useWindowDimensions();

  const sizes = useMemo(() => {
    const logoHeight = width * 0.065;
    const logoWidth = width * 0.22;

    // Font sizes
    const invoiceTitleFontSize = font(14);
    const invoiceItemFontSize = font(14);
    const thankYouTextFontSize = font(15);

    // Paddings
    const containerPaddingBottom = width * 0.026; // 10
    const topContainerPaddingTop = width * 0.032; // 12
    const topContainerPaddingBottom = width * 0.08; // 30
    const secondContainerPaddingHorizontal = isTabletDevice ? width * 0.12 : width * 0.042;
    const itemContainerPaddingHorizontal = isTabletDevice ? width * 0.12 : width * 0.042;

    const labelWidth = font(isTabletDevice ? 100 : 90);

    // Margins
    const containerMarginTop = width * 0.053; // 20
    const itemContainerMarginVertical = width * 0.013; // 5

    // Spacing / gaps
    const topContainerGap = width * 0.018; // 7
    const subSecondContainerGap = width * 0.026; // 10

    return {
      logoHeight,
      logoWidth,
      invoiceTitleFontSize,
      invoiceItemFontSize,
      thankYouTextFontSize,
      containerPaddingBottom,
      topContainerPaddingTop,
      topContainerPaddingBottom,
      secondContainerPaddingHorizontal,
      itemContainerPaddingHorizontal,
      containerMarginTop,
      itemContainerMarginVertical,
      topContainerGap,
      subSecondContainerGap,
      labelWidth,
    };
  }, [width, isTabletDevice]);

  const fetchInvoices = async () => {
    try {
      setIsLoading(true);
      const data = await invoiceService.getInvoiceItems(invoice.id, token);
      if (data?.status) {
        const customer = getInvoiceCustomerDetails(data);
        setInvoiceCustomer(customer || getInvoiceCustomerDetails(invoice));
        const bName =
          data?.businessName ||
          data?.data?.businessName ||
          data?.invoice?.businessName;
        if (bName) {
          setFetchedBusinessName(bName);
        }
        const uPhone =
          data?.userPhone ||
          data?.data?.userPhone ||
          data?.invoice?.userPhone;
        if (uPhone) {
          setFetchedUserPhone(uPhone);
        }
        // Call the calculation function with discount
        const invoiceForTax = data?.invoice || invoice;
        const result = calculateInvoiceData(
          normalizeInvoiceItemsTaxType(
            data?.items,
            invoiceForTax,
            business?.stateId,
            invoiceForTax?.customerStateId ?? invoiceCustomer?.stateId,
          ),
          invoice?.discountAmount || 0,
          invoice?.totalAmount,
        );
        // Update all states with the returned values
        const sortedItems = [...result.items].sort((a, b) => {
          const gstA = parseFloat(a.gstPercentage) || 0;
          const gstB = parseFloat(b.gstPercentage) || 0;
          return gstA - gstB;
        });
        setTotalQuantity(result.totalQuantity);
        setSubTotalAmount(result.subTotalAmount);
        setBreakdownTotalAmount(result.breakdownTotalAmount);
        setRoundOffAmount(result.roundOffAmount);
        setInvoiceItems(sortedItems);
        const grouped = Object.values(
          result.gstListCalculate.reduce((acc, item) => {
            const isIgst = item.gstType === 'IGST';
            const fullRate = isIgst ? item.gstPercentage : item.gstPercentage * 2;
            const key = `${fullRate}:${isIgst ? 'igst' : 'cgst'}`;

            if (!acc[key]) {
              acc[key] = {
                gstPercentage: fullRate,
                isIgst,
                items: [],
                totalRate: 0,
                totalGstAmount: 0,
              };
            }

            acc[key].items.push(item);

            // GST amount should sum normally
            acc[key].totalGstAmount += item.gstAmount;

            // Rate should count only once per product
            if (item.gstType === 'CGST' || item.gstType === 'IGST') {
              acc[key].totalRate += item.rate;
            }

            return acc;
          }, {}),
        );
        const sortedGrouped = grouped.sort(
          (a, b) => a.gstPercentage - b.gstPercentage,
        );

        setGroupedGstList(sortedGrouped);
        console.log('invoiceItems ' + JSON.stringify(result.items));
        console.log('grouped ' + JSON.stringify(grouped));
      }
    } catch (error) {
      // Handle error
    } finally {
      setTimeout(() => {
        setIsLoading(false);
      }, 200);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [invoice, token]);

  const hasAnyHsn = invoiceItems.some(item => item?.hsnCode || item?.hsn || (item?.gstPercentage && parseFloat(item?.gstPercentage) > 0));

  return (
    <Layout>
      <SecondaryHeader
        title="Invoice Details"
        isNotification={false}
        isQuestion={false}
        isSearch={false}
        handleBack={() => {
          navigation.reset({
            index: 0,
            routes: [{name: 'Home'}],
          });
        }}
      />
      {isLoading ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            gap: 30,
          }}>
          <ActivityIndicator color={colors.primary} size={'large'} />
          <Text
            style={{
              color: colors.border,
              fontSize: font(14),
              fontFamily: fonts.inMedium,
            }}>
            Loading Invoice Details
          </Text>
        </View>
      ) : (
        <>
        {isCancelled && (
          <View pointerEvents="none" style={styles.cancelledStampOverlay}>
            <View style={styles.cancelledStampBox}>
              <Text style={styles.cancelledStampText}>CANCELLED</Text>
            </View>
          </View>
        )}
        <ScrollView
          style={{flex: 1}}
          contentContainerStyle={{paddingBottom: 20}}>
          <View
            style={[
              styles.container,
              {
                paddingBottom: sizes.containerPaddingBottom,
                marginTop: sizes.containerMarginTop,
              },
            ]}>
            <View
              style={[
                styles.topContainer,
                {
                  paddingTop: sizes.topContainerPaddingTop,
                  paddingBottom: sizes.topContainerPaddingBottom,
                  gap: sizes.topContainerGap,
                },
              ]}>
              <Text style={[styles.documentTitle, {fontSize: font(18)}]}>
                {business?.gstNumber?.trim() ? 'Tax Invoice' : 'Invoice'}
              </Text>
              <Image
                source={{uri: `${API_URL}files/logo/${business?.logoUrl}`}}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={[styles.businessText, {fontSize: font(20)}]}>
                {fetchedBusinessName || business?.name}
              </Text>
              {(fetchedUserPhone || business?.phone) && (
                <View style={styles.topKeyValueStyle}>
                  <Text style={[styles.valueText, {fontSize: font(14)}]}>
                    {fetchedUserPhone || business?.phone}
                  </Text>
                </View>
              )}
              <View style={styles.topKeyValueStyle}>
                <Text
                  style={[
                    styles.valueText,
                    {width: '70%', fontSize: font(14), textAlign: 'center'},
                  ]}>
                  {business?.street}, {business?.city}, {business?.state},{' '}
                  {business?.pinCode}
                </Text>
              </View>
              {business?.gstNumber && (
                <View style={styles.topKeyValueStyle}>
                  <Text style={[styles.keyText, {fontSize: font(14)}]}>
                    GST NO :{' '}
                  </Text>
                  <Text style={[styles.valueText, {fontSize: font(14)}]}>
                    {business?.gstNumber}
                  </Text>
                </View>
              )}
            </View>
            
            <DottedDivider borderWidth={0.8} />
            
            <View
              style={[
                styles.secondContainer,
                {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
              ]}>
              <View
                style={[
                  styles.subSecondContainer,
                  {gap: sizes.subSecondContainerGap},
                ]}>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Text style={[styles.invoiceText, {fontSize: font(14), marginRight: 6}]}>
                    Inv :
                  </Text>
                  <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                    {invoice.invoiceNumber}
                  </Text>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center'}}>
                  <Text style={[styles.invoiceText, {fontSize: font(14), marginRight: 6}]}>
                    Date :
                  </Text>
                  <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                    {formatDate(invoice?.createdAt)}
                  </Text>
                </View>
              </View>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]} />
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Time : {convertTo12Hour(invoice?.createdAt)}
                </Text>
              </View>
            </View>
            
            {(invoice?.customerNumber || invoiceCustomer?.type === 'B2B') && (
              <DottedDivider borderWidth={0.8} />
            )}
            
            <View
              style={[
                styles.secondContainer,
                {
                  paddingHorizontal: sizes.secondContainerPaddingHorizontal,
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                },
              ]}>
              {invoiceCustomer?.type === 'B2B' && (
                <View style={{width: '100%', marginTop: margin(6), alignItems: 'flex-start'}}>
                  <Text style={{fontSize: font(10), fontFamily: fonts.onSemiBold, color: '#555'}}>
                    BILL TO
                  </Text>
                  {!!invoiceCustomer.companyName && (
                    <Text style={{fontSize: font(13), fontFamily: fonts.onBold, color: '#000'}}>
                      {invoiceCustomer.companyName}
                    </Text>
                  )}
                  {!!invoiceCustomer.address && (
                    <Text style={[styles.invoiceText, {fontSize: font(12)}]}>
                      {invoiceCustomer.address}
                    </Text>
                  )}
                  {!!invoiceCustomer.gstin && (
                    <Text style={[styles.invoiceText, {fontSize: font(12)}]}>
                      GSTIN : {invoiceCustomer.gstin}
                    </Text>
                  )}
                  {!!(invoiceCustomer.state?.name || invoiceCustomer.stateName ||
                    (typeof invoiceCustomer.state === 'string' ? invoiceCustomer.state : '') ||
                    states.find(state => Number(state.id) === Number(invoiceCustomer.stateId))?.name) && (
                    <Text style={[styles.invoiceText, {fontSize: font(12)}]}>
                      State : {invoiceCustomer.state?.name ||
                        invoiceCustomer.stateName ||
                        (typeof invoiceCustomer.state === 'string' ? invoiceCustomer.state : '') ||
                        states.find(state => Number(state.id) === Number(invoiceCustomer.stateId))?.name}
                    </Text>
                  )}
                  {!!invoice.customerNumber && (
                    <Text style={[styles.invoiceText, {fontSize: font(12)}]}>
                      Phone : +91 {invoice.customerNumber}
                    </Text>
                  )}
                </View>
              )}
              {invoiceCustomer?.type !== 'B2B' && invoice.customerNumber && (
                <View style={[styles.subSecondContainer, {width: '100%'}]}>
                  <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                    Customer Number : +91 {invoice.customerNumber}
                  </Text>
                </View>
              )}
            </View>
            
            <DottedDivider borderWidth={0.8} />
            
            {/* COLUMN HEADERS */}
            <View style={[styles.itemHeaderContainer, {paddingHorizontal: sizes.itemContainerPaddingHorizontal}]}>
              <View style={{width: '35%'}}>
                <Text style={[styles.invoiceTitle, {fontSize: sizes.invoiceTitleFontSize}]}>
                  Item
                </Text>
                {hasAnyHsn && (
                  <Text style={[styles.invoiceTitle, {fontSize: 12, marginTop: 2}]}>
                    HSN (GST)
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.invoiceTitle,
                  {
                    width: '10%',
                    textAlign: 'center',
                    fontSize: sizes.invoiceTitleFontSize,
                  },
                ]}>
                Qty
              </Text>
              <Text
                style={[
                  styles.invoiceTitle,
                  {
                    width: '25%',
                    textAlign: 'right',
                    fontSize: sizes.invoiceTitleFontSize,
                  },
                ]}>
                Price
              </Text>
              <Text
                style={[
                  styles.invoiceTitle,
                  {
                    width: '30%',
                    textAlign: 'right',
                    fontSize: sizes.invoiceTitleFontSize,
                  },
                ]}>
                Amount
              </Text>
            </View>
            
            <DottedDivider borderWidth={0.8} />
            
            {/* ITEMS LIST LOOP */}
            {invoiceItems.map((item, index) => {
              const itemName = item.productName || item.name || 'Unnamed Item';
              const hsnCode = item?.hsnCode || item?.hsn || '';
              const gstRate = item?.gstPercentage && parseFloat(item.gstPercentage) > 0 
                ? `${parseFloat(item.gstPercentage)}%` 
                : '';

              return (
                <View style={[styles.itemRowContainer, {paddingHorizontal: sizes.itemContainerPaddingHorizontal}]} key={index + '_item'}>
                  <View style={{width: '35%'}}>
                    <Text style={[styles.invoiceItem, {fontSize: sizes.invoiceItemFontSize}]}>
                      {itemName}
                    </Text>
                    {hasAnyHsn && (hsnCode || gstRate) && (
                      <Text style={[styles.invoiceHsnGstText, {fontSize: font(12)}]}>
                        {`${hsnCode}${gstRate ? `(${gstRate})` : ''}`}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.invoiceItem,
                      {
                        width: '10%',
                        textAlign: 'center',
                        fontSize: sizes.invoiceItemFontSize,
                      },
                    ]}>
                    {item.quantity}
                  </Text>
                  <Text
                    style={[
                      styles.invoiceItem,
                      {
                        width: '25%',
                        textAlign: 'right',
                        fontSize: sizes.invoiceItemFontSize,
                      },
                    ]}>
                    ₹{Number(item?.originalPrice || 0).toFixed(2)}
                  </Text>
                  <Text
                    style={[
                      styles.invoiceTitle,
                      {
                        width: '30%',
                        textAlign: 'right',
                        fontSize: sizes.invoiceTitleFontSize,
                      },
                    ]}>
                    ₹{(Number(item.originalPrice || 0) * Number(item.quantity || 0)).toFixed(2)}
                  </Text>
                </View>
              );
            })}
            
            <DottedDivider borderWidth={0.8} />
            
            <View
              style={[
                styles.secondContainer,
                {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
              ]}>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Total Quantity : {totalQuantity}
                </Text>
              </View>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Sub Total : ₹{subTotalAmount.toFixed(2)}
                </Text>
              </View>
            </View>
            
            {invoice?.discountAmount > 0 && (
              <View
                style={[
                  styles.secondContainer,
                  {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
                ]}>
                <View style={styles.subSecondContainer}>
                  <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                    Total Discount:
                  </Text>
                </View>
                <View style={styles.subSecondContainer}>
                  <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                    ₹{Number(invoice?.discountAmount).toFixed(2)}
                  </Text>
                </View>
              </View>
            )}
            
            {groupedGstList.length > 0 && <DottedDivider borderWidth={0.8} />}

            {/* GST BREAKDOWN SECTION */}
            {groupedGstList.map((item, index) => (
              <View style={{marginBottom: 10}} key={index + 'grouped_gst_parent'}>
                <View
                  style={[
                    styles.secondContainerForGSTPercentage,
                    {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
                  ]}>
                  <View style={styles.subSecondContainer}>
                    <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                      {Number(item.gstPercentage).toFixed(2)}% GST Items
                    </Text>
                  </View>
                  <View style={styles.subSecondContainer}>
                    <Text style={[styles.invoiceText, {fontSize: font(14)}]} />
                  </View>
                </View>
                <View
                  style={[
                    styles.secondContainer,
                    {
                      paddingHorizontal: sizes.secondContainerPaddingHorizontal,
                      marginTop: margin(-1),
                    },
                  ]}>
                  <View style={styles.subSecondContainer}>
                    <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                      Taxable Value
                    </Text>
                  </View>
                  <View style={styles.subSecondContainer}>
                    <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                      {item?.totalRate.toFixed(2)}
                    </Text>
                  </View>
                </View>
                <View style={{marginTop: margin(2)}}>
                  {item?.items.map((gstitem, i) => (
                    <View
                      key={i + 'gst_list'}
                      style={[
                        styles.secondContainer,
                        {
                          paddingHorizontal: sizes.secondContainerPaddingHorizontal,
                          marginTop: margin(-2),
                        },
                      ]}>
                      <View style={styles.subSecondContainer}>
                        <Text style={[styles.gstText, {fontSize: font(14)}]}>
                          {gstitem?.gstType} {gstitem?.gstPercentage}%
                        </Text>
                      </View>
                      <View style={styles.subSecondContainer}>
                        <Text style={[styles.gstText, {fontSize: font(14)}]}>
                          {gstitem?.gstAmount.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))}

            <View
              style={[
                styles.secondContainer,
                {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
              ]}>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Total Amount
                </Text>
              </View>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  ₹{breakdownTotalAmount.toFixed(2)}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.secondContainer,
                {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
              ]}>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Round Off
                </Text>
              </View>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  {roundOffAmount > 0 ? '+' : roundOffAmount < 0 ? '-' : ''}₹
                  {Math.abs(roundOffAmount).toFixed(2)}
                </Text>
              </View>
            </View>

            <DottedDivider borderWidth={0.8} />
            
            <View
              style={[
                styles.secondContainer,
                {paddingHorizontal: sizes.secondContainerPaddingHorizontal},
              ]}>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: 15}]}>
                  Payment : {new String(invoice?.paymentMode).toUpperCase()}
                </Text>
              </View>
              <View style={styles.subSecondContainer}>
                <Text style={[styles.invoiceText, {fontSize: font(14)}]}>
                  Final Amount : ₹{Number(invoice.totalAmount).toFixed(2)}
                </Text>
              </View>
            </View>
            
            <DottedDivider borderWidth={0.8} />
            
            <Text style={[styles.thankYouText, {fontSize: sizes.thankYouText}]}>
              Thank You & Visit Again
            </Text>
          </View>
        </ScrollView>
        </>
      )}
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
  },
  cancelledStampOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelledStampBox: {
    borderWidth: 4,
    borderColor: colors.error,
    borderRadius: 8,
    paddingVertical: padding(6),
    paddingHorizontal: padding(24),
    opacity: 0.85,
    transform: [{rotate: '-25deg'}],
  },
  cancelledStampText: {
    fontSize: font(32),
    fontFamily: fonts.inBold,
    color: colors.error,
    letterSpacing: 2,
  },
  topContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  documentTitle: {
    fontFamily: fonts.onBold,
    color: '#000',
  },
  logo: {
    width: icon(100),
    height: icon(100),
  },
  businessText: {
    fontFamily: fonts.onBold,
    color: '#000',
  },
  topKeyValueStyle: {
    flexDirection: 'row',
    gap: 5,
  },
  keyText: {
    fontFamily: fonts.onSemiBold,
    color: '#000',
  },
  valueText: {
    fontFamily: fonts.onMedium,
    color: '#000',
  },
  secondContainer: {
    marginVertical: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  secondContainerForGSTPercentage: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subSecondContainer: {
    // Gap custom handle korle ekhane korte paren
  },
  invoiceText: {
    fontFamily: fonts.inSemiBold,
    color: '#000000',
  },
  itemHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 8,
  },
  itemRowContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginVertical: 6,
  },
  invoiceTitle: {
    fontFamily: fonts.inBold,
    color: '#000000',
  },
  invoiceItem: {
    fontFamily: fonts.inMedium,
    color: '#000000',
  },
  invoiceHsnGstText: {
    fontFamily: fonts.inMedium,
    color: '#555555',
    marginTop: 2,
  },
  thankYouText: {
    fontFamily: fonts.inBold,
    color: '#000000',
    textAlign: 'center',
    marginVertical: 10,
  },
  gstText: {
    fontFamily: fonts.inMedium,
    color: '#000000',
  },
});

export default InvoiceDetails;
