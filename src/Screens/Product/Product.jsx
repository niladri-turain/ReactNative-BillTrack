import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';
import {Layout} from '../Layout';
import {
  BottomSheetInput,
  EmptyProductComponent,
  GstSelectModal,
  ProductCard,
  ProductCardRow,
  ProductUnitModal,
  SecondaryHeader,
  ShimmerProductCard,
  SimpleTextInput,
  StepGuide,
} from '../../Components';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  font,
  gap,
  icon,
  isTabletDevice,
  margin,
  padding,
} from '../../utils/responsive';
import Lucide from '@react-native-vector-icons/lucide';
import {colors} from '../../utils/colors';
import {fonts} from '../../utils/fonts';
import Octicons from '@react-native-vector-icons/octicons';
import ImageCropPicker from 'react-native-image-crop-picker';
import {requestPermission} from '../../utils/helper';
import {
  validateName,
  validatePrice,
} from '../../utils/validator';
import ToastService from '../../Components/Toasts/ToastService';
import {productService} from '../../Services/ProductService';
import {useAuthToken, useGstEnabled, useBusiness} from '../../Contexts/AuthContext';
import {API_URL} from '../../utils/config';
import {useProduct} from '../../Contexts/ProductContexts';
import {useNavigation, useRoute} from '@react-navigation/native';
import {unitService} from '../../Services/UnitService';

const {width: screenWidth} = Dimensions.get('window');
const NUMBER_OF_COLUMNS = isTabletDevice ? 4 : 3;
const HORIZONTAL_PADDING = 16;
const GAP_BETWEEN_ITEMS = 10;
const ITEM_WIDTH =
  (screenWidth -
    HORIZONTAL_PADDING * 2 -
    GAP_BETWEEN_ITEMS * (NUMBER_OF_COLUMNS - 1)) /
  NUMBER_OF_COLUMNS;
const imageWidth = screenWidth - HORIZONTAL_PADDING * 2;
const imageHeight = imageWidth * 2;

const Product = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const doRefreshPage = route.params?.doRefresh || false;
  const {Products, resetProducts, addProduct, removeProduct} = useProduct();
  const isGstEnbaled = useGstEnabled();
  const business = useBusiness();
  const businessCategoryId = business?.businessCategoryId;
  const token = useAuthToken();
  const [showModal, setShowModal] = useState(false);
  // Bumped on every open so Android gets a brand-new native dialog each time.
  // Without this, closing the popup with the system back button/gesture can
  // leave the old dialog stuck, so the next edit tap doesn't open it.
  const [modalKey, setModalKey] = useState(0);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [isColumn, setIsColumn] = useState(true);
  const [productId, setProductId] = useState(null);
  const [productImage, setProductImage] = useState(null);
  const [productImageFailed, setProductImageFailed] = useState(false);
  const [productName, setProductName] = useState('');
  const [productNameError, setProductNameError] = useState('');
  const [productUnit, setProductUnit] = useState('NA');
  const [productUnitError, setProductUnitError] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [productPriceError, setProductPriceError] = useState('');
  const [hsnCode, setHsnCode] = useState('');


  const [searchQuery, setSearchQuery] = useState('');
  // Bumped on blur to remount the header, closing its search box
  const [headerKey, setHeaderKey] = useState(0);

  // Step Guide
  const [guideStep, setGuideStep] = useState(0);
  const [guideTargetLayout, setGuideTargetLayout] = useState(null);
  const addItemButtonRef = useRef(null);
  const addModalButtonRef = useRef(null);

  const measureAndShow = (ref, step) => {
    if (ref.current) {
      ref.current.measure((x, y, width, height, pageX, pageY) => {
        if (pageX || pageY) {
          setGuideTargetLayout({x: pageX, y: pageY, width, height});
          setGuideStep(step);
        }
      });
    }
  };

  useEffect(() => {
    const checkGuide = async () => {
      if (await AsyncStorage.getItem('skipAllStepGuides')) return;
      const hasSeenStep1 = await AsyncStorage.getItem('hasSeenProductStep1');
      if (!hasSeenStep1 && Products.length === 0 && !isLoading) {
        setTimeout(() => {
          measureAndShow(addItemButtonRef, 1);
        }, 1000);
      }
    };
    checkGuide();
  }, [Products.length, isLoading]);

  const closeGuide = async () => {
    if (guideStep === 1) {
      setGuideStep(0);
      await AsyncStorage.setItem('hasSeenProductStep1', 'true');
    } else if (guideStep === 2) {
      setGuideStep(0);
      await AsyncStorage.setItem('hasSeenProductStep2', 'true');
    }
  };

  // Loading state
  const [isLoading, setIsLoading] = useState(Products.length === 0);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);

  // modal states
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [units, setUnits] = useState([]);
  const [hsnModalVisible, setHsnModalVisible] = useState(false);

  const [lastProductsLength, setLastProductsLength] = useState(Products.length);

  const setInitialValueOfModal = () => {
    setProductImage(null);
    setProductImageFailed(false);
    setProductName('');
    setProductNameError('');
    setProductUnit('NA');
    setProductUnitError('');
    setProductPrice('');
    setProductPriceError('');
    setHsnCode('');
  };

  const handleOpenModal = () => {
    setModalKey(k => k + 1);
    setShowModal(true);
    const checkStep2 = async () => {
      if (await AsyncStorage.getItem('skipAllStepGuides')) return;
      const hasSeenStep2 = await AsyncStorage.getItem('hasSeenProductStep2');
      if (!hasSeenStep2) {
        setTimeout(() => {
          measureAndShow(addModalButtonRef, 2);
        }, 800);
      }
    };
    checkStep2();
    if (guideStep === 1) {
      setGuideStep(0);
      AsyncStorage.setItem('hasSeenProductStep1', 'true');
    }
  };

  const handleCloseModal = () => {
    Keyboard.dismiss();
    setUnitModalVisible(false);
    setHsnModalVisible(false);
    setGuideStep(step => (step === 2 ? 0 : step));
    setShowModal(false);
    setInitialValueOfModal();
  };

  const handleEdit = item => {
    setProductId(item.id);
    setProductName(item.name);
    setProductPrice(item.price || '');
    setProductUnit(item.unitType?.toUpperCase() || 'NA');
    setProductImage(item.logo);
    setProductImageFailed(false);
    setHsnCode(item.hsn);
    handleOpenModal();
    setIsNewProduct(false);
  };
  // renderItem is memoised, so always call the latest handleEdit through a ref
  // instead of the copy captured on the first render.
  const handleEditRef = useRef(handleEdit);
  handleEditRef.current = handleEdit;
  const onEditItem = useCallback(item => handleEditRef.current(item), []);

  const renderItem = useCallback(
    ({item, index}) =>
      isColumn ? (
        <ProductCard
          width={ITEM_WIDTH}
          item={{
            id: item.id,
            title: item.name,
            price: item.price,
            image: item?.logo,
          }}
          handleLongPress={() => onEditItem(item)}
          editFunction={() => onEditItem(item)}
        />
      ) : (
        <ProductCardRow
          onpressCard={() => onEditItem(item)}
          item={{
            id: item.id,
            title: item.name,
            price: item.price,
            image: item?.logo,
            unit: item.unitType,
          }}
        />
      ),
    [isColumn, onEditItem],
  );

  const renderLoadingItem = useCallback(
    ({index}) => <ShimmerProductCard width={ITEM_WIDTH} />,
    [],
  );

  const getProducts = async (silent = false) => {
    try {
      if (!silent && Products.length === 0) {
        setIsLoading(true);
      }
      const data = await productService.getAllProducts(token);
      if (data?.status) {
        await resetProducts(data?.data || []);
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  };

  const getUnits = async () => {
    if (!token || !businessCategoryId) return;
    try {
      const data = await unitService.getUnitsByBusinessCategory(token, businessCategoryId);
      if (data?.status) {
        const fetchedUnits = data?.data || [];
        const hasNaUnit = fetchedUnits.some(
          unit => unit?.name?.toUpperCase() === 'NA' || unit?.shortName?.toUpperCase() === 'NA',
        );
        setUnits(hasNaUnit ? fetchedUnits : [{name: 'NA', shortName: 'NA'}, ...fetchedUnits]);
      }
    } catch (error) {
      console.error("Failed to fetch units:", error);
      ToastService.show({message: 'Failed to load units', type: 'error', position: 'top'});
    }
  };


  const handlePickImag = async () => {
    // const hasPermission = await requestPermission();
    // if (!hasPermission) {
    //   ToastAndroid.show('Permission denied', ToastAndroid.SHORT);
    //   return;
    // }

    ImageCropPicker.openPicker({
      width: 1200,
      height: 900,
      compressImageQuality: 0.8,
      avoidEmptySpaceAroundImage: true,
      cropping: true,
      mediaType: 'photo',
    })
      .then(image => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp,image/jpg'];
        if (allowedTypes.includes(image.mime)) {
          setProductImage(image);
          setProductImageFailed(false);
        } else {
          ToastAndroid.show(
            'Only JPG, PNG, and WEBP files are allowed',
            ToastAndroid.SHORT,
          );
        }
      })
      .catch(err => {
        if (err.code !== 'E_PICKER_CANCELLED') {
          ToastAndroid.show('Image not selected', ToastAndroid.SHORT);
        }
      });
  };

  // The name field only errors when the full name matches another product.
  const isDuplicateName = useMemo(() => {
    const name = productName.trim().toLowerCase();
    if (!name) return false;
    return Products.some(product => {
      if (!isNewProduct && product.id === productId) return false;
      return product.name?.trim().toLowerCase() === name;
    });
  }, [Products, productName, productId, isNewProduct]);

  const handleSave = async () => {
    setProductNameError('');
    setProductUnitError('');
    setProductPriceError('');
    const showError = message =>
      ToastService.show({message, type: 'error', position: 'top'});

    if (!productName?.trim()) {
      setProductNameError('Please enter a product name');
      return;
    }

    const normalizedName = productName.trim();

    if (isDuplicateName) {
      setProductNameError('Product already exists');
      return;
    }

    if (!productUnit) {
      setProductUnitError('Please select a unit');
      return;
    }

    if (!productPrice || !validatePrice(productPrice)) {
      setProductPriceError('Please enter a valid price');
      return;
    }
    let isImageInserted = false;

    if (productImage && typeof productImage !== 'string') {
      isImageInserted = true;
    }

    if (isNewProduct) {
      try {
        setIsSaveLoading(true);
        const payload = {
          name: normalizedName,
          price: productPrice,
          unit: productUnit,
          token: token,
        };
        if (hsnCode) {
          payload.hsnId = hsnCode?.id;
        }
        if (isImageInserted) {
          payload.productImage = {
            uri: productImage.path,
            type: productImage.mime,
            name: productImage.filename,
          };
        }
        const data = await productService.createProduct({...payload});
        if (data?.status) {
          ToastService.show({
            message: 'Product created successfully',
            type: 'success',
            position: 'top',
          });
          await addProduct(data?.data);
          setTimeout(() => {
            handleCloseModal();
          }, 1);
        } else {
        }
      } catch (error) {
      } finally {
        setIsSaveLoading(false);
      }
      return;
    }

    try {
      setIsSaveLoading(true);
      const data = await productService.updateproduct(token, {
        name: normalizedName,
        id: productId,
        price: productPrice,
        unit: productUnit,
        hsnId: hsnCode?.id,
        productImage: isImageInserted
          ? {
              uri: productImage.path,
              type: productImage.mime,
              name: productImage.filename,
            }
          : null,
      });
      if (data?.status) {
        ToastService.show({
          message: 'Product updated successfully',
          type: 'success',
          position: 'top',
        });
        await addProduct(data?.data);
        setTimeout(() => {
          handleCloseModal();
        }, 1);
      } else {
        ToastService.show({
          message: 'Something went wrong',
          type: 'error',
          position: 'top',
        });
      }
    } catch (error) {
    } finally {
      setIsSaveLoading(false);
    }
  };

  const handleDeleteProduct = () => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          onPress: async () => {
            try {
              setIsDeleteLoading(true);
              const data = await productService.deleteProductById(
                token,
                productId,
              );
              if (data?.status) {
                ToastService.show({
                  message: data?.message,
                  type: 'success',
                  position: 'top',
                });
                await removeProduct(productId);
                handleCloseModal();
              } else {
                ToastService.show({
                  message: data?.message,
                  type: 'error',
                  position: 'top',
                });
              }
            } catch (error) {
              ToastAndroid.show('Something went wrong', ToastAndroid.SHORT);
            } finally {
              setIsDeleteLoading(false);
            }
          },
        },
      ],
      {cancelable: false},
    );
  };

  useEffect(() => {
    if (Products.length === 0 || doRefreshPage) {
      getProducts();
    } else if (Products.length !== lastProductsLength) {
      getProducts(true);
      setLastProductsLength(Products.length);
    }
  }, [Products.length, doRefreshPage, lastProductsLength]);

  useEffect(() => {
    // Fetch units when component mounts or businessCategoryId/token changes
    getUnits();
  }, [token, businessCategoryId]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await getProducts();
    setIsRefreshing(false);
  };

  // Tab screens stay mounted, so clear the search when leaving Product;
  // coming back should show the full list, not the last search.
  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      setSearchQuery('');
      setHeaderKey(k => k + 1);
    });
    return unsubscribe;
  }, [navigation]);

  const searchQueryChange = text => {
    setSearchQuery(text);
  };

  const filteredProduct = useMemo(() => {
    if (searchQuery.trim() === '' || !searchQuery) {
      return Products;
    }
    return Products.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  }, [Products, searchQuery]);

  return (
    <Layout>
      <SecondaryHeader
        key={headerKey}
        title={'Product List'}
        isApps={true}
        handleAppClick={() => {
          setIsColumn(prev => !prev);
        }}
        query={searchQuery}
        onchangeText={searchQueryChange}
        isQuestion={false}
        isRestart={true}
        handleRestartClick={onRefresh}
        handleBack={() => {
          navigation.navigate('Home', { screen: 'Home' });
        }}
      />
      <FlatList
        key={isColumn ? 'd' : 're'}
        style={{flex: 1}}
        contentContainerStyle={styles.container}
        data={isLoading ? [1, 2, 3, 4, 5, 6] : filteredProduct}
        keyExtractor={(_, index) => index + '_items'}
        renderItem={isLoading ? renderLoadingItem : renderItem}
        numColumns={isColumn ? NUMBER_OF_COLUMNS : 1}
        columnWrapperStyle={isColumn && styles.columnWrapperStyle}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.primary, colors.sucess, colors.error]}
            tintColor={colors.sucess}
          />
        }
        ListEmptyComponent={() => <EmptyProductComponent />}
      />
      <TouchableOpacity
        ref={addItemButtonRef}
        style={styles.addBtn}
        onPress={() => {
          setIsNewProduct(true);
          handleOpenModal();
        }}>
        <Text style={styles.addBtnText}>Add New Item</Text>
        <Lucide name="plus" size={10} color={'#fff'} />
      </TouchableOpacity>

      <StepGuide
        visible={guideStep === 1}
        onClose={closeGuide}
        targetLayout={guideTargetLayout}
        text="to add product"
        arrowPosition="bottom"
      />

      <Modal
        key={Platform.OS === 'android' ? modalKey : undefined}
        visible={showModal}
        // iOS: transparent keeps the screen behind visible instead of black
        transparent={Platform.OS === 'ios'}
        animationType="slide"
        backdropColor={'#00000005'}
        onRequestClose={handleCloseModal}>
        <Pressable onPress={handleCloseModal} style={styles.modelContainer}>
          <KeyboardAwareScrollView
            style={{maxHeight: '90%'}}
            contentContainerStyle={Platform.OS === 'ios' ? styles.modalScrollContentIos : undefined}
            enableOnAndroid
            extraScrollHeight={20}
            keyboardOpeningTime={0}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag">
          <Pressable onPress={() => {}} style={styles.modelSubContainer}>
            <View style={styles.imageCOntainer}>
              <Image
                style={styles.image}
                onError={() => setProductImageFailed(true)}
                source={
                  productImageFailed
                    ? require('./../../../asset/images/emptyimg.jpg')
                    : productImage
                    ? typeof productImage === 'string'
                      ? (() => {
                          let uri = productImage;
                          if (uri.includes('http')) {
                            // Fix double prefix and upgrade to https
                            const parts = uri.split('http');
                            uri = 'http' + parts[parts.length - 1];
                            uri = uri.replace('http://', 'https://');
                          } else {
                            // Relative path - product images are served from product folder.
                            uri = `${API_URL}files/product/${uri}`;
                          }
                          return {uri};
                        })()
                      : {uri: productImage?.path}
                    : require('./../../../asset/images/emptyimg.jpg')
                }
                resizeMode="cover"
              />
              <View style={styles.uploadBtnContainer}>
                <TouchableOpacity
                  style={styles.uploadBtn}
                  onPress={handlePickImag}>
                  <Octicons name="upload" size={icon(14)} color={'#fff'} />
                  <Text style={styles.uploadBtnText}>Upload image</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.inputContainer}>
              <View style={styles.inputSubContainer}>
                <Text style={styles.labelText}>Product Name</Text>
                <SimpleTextInput
                  placeholder={''}
                  value={productName}
                  setValue={(val) => {
                    setProductName(
                      val
                        .replace(/ {2,}/g, ' ')
                        .replace(/^ /, ''),
                    );
                    setProductNameError('');
                  }}
                  hasError={isDuplicateName || !!productNameError}
                  multiline={true}
                />
                {(isDuplicateName || !!productNameError) && (
                  <Text style={{color: colors.error, fontSize: 12, marginTop: -5}}>
                    {productNameError || 'Product already exists'}
                  </Text>
                )}
              </View>
              <View style={[styles.inputDoubleContianer, {marginTop: margin(10)}]}>
                <View style={[styles.inputSubContainer, {width: '45%'}]}>
                  <Text style={styles.labelText}>Unit</Text>
                  <BottomSheetInput
                    label={productUnit}
                    onPress={() => {
                      setUnitModalVisible(true);
                      setProductUnitError('');
                    }}
                    hasError={!!productUnitError}
                  />
                  {!!productUnitError && (
                    <Text style={{color: colors.error, fontSize: 12, marginTop: -5}}>
                      {productUnitError}
                    </Text>
                  )}
                </View>
                <View style={[styles.inputSubContainer, {width: '45%'}]}>
                  <Text style={styles.labelText}>
                    Price{isGstEnbaled ? '(Including GST)' : '(Selling Price)'}
                  </Text>
                  <SimpleTextInput
                    placeholder={''}
                    value={productPrice}
                    setValue={(val) => {
                      // Accept up to 7 integer digits and 2 decimal digits;
                      // prices must start with 1-9 (no zero prefix).
                      if (/^(?:[1-9]\d{0,6}(?:\.\d{0,2})?)?$/.test(val)) {
                        setProductPrice(val);
                        setProductPriceError('');
                      }
                    }}
                    keyboardType="decimal-pad"
                    maxLength={10}
                    hasError={(productPrice && !validatePrice(productPrice)) || !!productPriceError}
                  />
                  {!!productPriceError && (
                    <Text style={{color: colors.error, fontSize: 12, marginTop: -5}}>
                      {productPriceError}
                    </Text>
                  )}
                </View>
              </View>
              {isGstEnbaled && (
                <View style={[styles.inputDoubleContianer, {marginTop: margin(10)}]}>
                  <View style={[styles.inputSubContainer, {width: '45%'}]}>
                    <Text style={styles.labelText}>HSN Code</Text>
                    <BottomSheetInput
                      label={hsnCode?.hsnCode || 'Select HSN'}
                      onPress={() => {
                        setHsnModalVisible(true);
                      }}
                    />
                  </View>
                  <View style={[styles.inputSubContainer, {width: '45%'}]}>
                    <Text style={styles.labelText}>GST %</Text>
                    <SimpleTextInput
                      placeholder={''}
                      value={hsnCode ? String(Number(hsnCode.cGst) + Number(hsnCode.sGst)) : ''}
                      setValue={() => {}}
                      disabled={true}
                    />
                  </View>
                </View>
              )}
            </View>
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.saveBtn, {backgroundColor: colors.error}]}
                disabled={isDeleteLoading}
                onPress={isNewProduct ? handleCloseModal : handleDeleteProduct}>
                {isDeleteLoading ? (
                  <ActivityIndicator color={'#fff'} size={'small'} />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {isNewProduct ? 'Cancel' : 'Delete'}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                ref={addModalButtonRef}
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={isSaveLoading}>
                {isSaveLoading ? (
                  <ActivityIndicator color={'#fff'} size={'small'} />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {isNewProduct ? 'ADD' : 'UPDATE'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
          </KeyboardAwareScrollView>
        </Pressable>
        <StepGuide
          visible={guideStep === 2}
          onClose={closeGuide}
          targetLayout={guideTargetLayout}
          text={isNewProduct ? 'add the product' : 'update product'}
          arrowPosition="bottom"
        />
        {/* iOS can show only one modal at a time unless the next one is nested inside it */}
        <ProductUnitModal
          visible={unitModalVisible}
          value={productUnit}
          setValue={(val) => {
            setProductUnit(val);
            // Assuming val is the name of the unit
            setProductUnitError('');
          }}
          handleCancel={() => setUnitModalVisible(false)}
          units={units} // Pass the fetched units to the modal
        />
        <GstSelectModal
          visible={hsnModalVisible}
          handleCancel={() => setHsnModalVisible(false)}
          value={hsnCode}
          setValue={setHsnCode}
          token={token}
          businessCategoryId={businessCategoryId}
        />
      </Modal>
    </Layout>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: padding(16),
    marginTop: margin(16),
    paddingBottom: padding(80),
  },
  columnWrapperStyle: {
    gap: GAP_BETWEEN_ITEMS,
    paddingBottom: padding(16),
  },
  addBtn: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: colors.sucess,
    paddingHorizontal: padding(20),
    paddingVertical: padding(12),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 1000,
    gap: gap(8),
  },
  addBtnText: {
    fontSize: font(12),
    fontFamily: fonts.inMedium,
    color: '#fff',
  },
  modalScrollContentIos: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  modelContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    // backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modelSubContainer: {
    backgroundColor: '#fff',
    marginHorizontal: margin(16),
    padding: padding(16),
    borderRadius: 5,
    width: screenWidth - HORIZONTAL_PADDING * 2,
  },
  imageCOntainer: {
    width: isTabletDevice ? '70%' : '100%',
    aspectRatio: isTabletDevice ? 21 / 9 : 16 / 9,
    alignSelf: 'center',
    borderRadius: 8,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  uploadBtnContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: gap(5),
    paddingHorizontal: padding(isTabletDevice ? 18 : 24),
    paddingVertical: padding(isTabletDevice ? 8 : 10),
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  uploadBtnText: {
    fontSize: font(isTabletDevice ? 12 : 14),
    fontFamily: fonts.inBold,
    color: '#fff',
  },
  inputContainer: {
    marginVertical: 16,
  },
  inputSubContainer: {
    gap: gap(8),
  },
  inputDoubleContianer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: gap(16),
    marginBottom: 10,
  },
  saveBtn: {
    paddingVertical: padding(8),
    paddingHorizontal: margin(20),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.sucess,
    borderRadius: 5,
  },
  saveBtnText: {
    fontSize: font(14),
    fontFamily: fonts.onSemiBold,
    color: '#fff',
  },
  labelText: {
    fontSize: font(12),
    fontFamily: fonts.onMedium,
    color: '#000',
  },
});

export default Product;
