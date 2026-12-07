import { RefreshControl, ScrollView, StyleSheet, View, Text, Image } from 'react-native';
import React, { useState } from 'react';
import { Layout } from '../../Layout';
import { SecondaryHeader } from '../../../Components';
import AppSwitch from '../../../Components/common/AppSwitch';
import { useAppSettings } from '../../../Contexts/AppSettingContexts';
import { useAuth, useAuthToken } from '../../../Contexts/AuthContext';
import { subscriptionService } from '../../../Services/SubscriptionService';
import { colors } from '../../../utils/colors';
import Ionicons from '@react-native-vector-icons/ionicons';



const AppSettings = () => {
  const { appSettings, updateAppSettings, printLocked, smsLocked } = useAppSettings();
  const { resetSubscription } = useAuth();
  const token = useAuthToken();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = async () => {
    setIsRefreshing(true);
    try {
      const response = await subscriptionService.currentSubscription(token);
      if (response?.status) {
        resetSubscription(response?.data);
      }
    } catch (error) {
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <Layout>
      <SecondaryHeader
        title="App Settings"
        isSearch={false}
        isQuestion={false}
        isNotification={false}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }>

        {/* ১. Send WhatsApp Card — locked to the current plan's WHATSAPP_SHARING entitlement */}
        <SettingCard
          title="Send WhatsApp"
          subtitle="Send Bill to WhatsApp"
          isPremium={false}
          locked={true}
          value={appSettings.SEND_TO_WHATSAPP}
          iconName="logo-whatsapp"
          iconBgColor="#E8F8EF"
        />

        {/* ২. Print on Create Bill Card — needs the current plan's BILL_PRINTING
            entitlement to be usable at all, but once granted the user can
            manually turn it on/off */}
        <SettingCard
          title="Print on Create Bill"
          subtitle="Automatically print bill when 'Print' button is pressed in create bill"
          isPremium={true}
          locked={printLocked}
          value={appSettings.PRINT_ON_CREATE_BILL}
          onValueChange={val => updateAppSettings('PRINT_ON_CREATE_BILL', val)}
          iconText="🖨️"
          iconBgColor="#FFF0E6"
        />

        {/* ৩. Send SMS Card — needs the current plan's SMS_SENDING entitlement
            to be usable at all, but once granted the user can manually turn
            it on/off */}
        <SettingCard
          title="Send SMS"
          subtitle="Send Bill to SMS"
          isPremium={true}
          locked={smsLocked}
          value={appSettings.SEND_TO_SMS}
          onValueChange={val => updateAppSettings('SEND_TO_SMS', val)}
          iconText="✉️"
          iconBgColor="#EBF3FF"
        />

      </ScrollView>
    </Layout>
  );
};


const SettingCard = ({ title, subtitle, isPremium, locked, value, onValueChange, iconText, iconName, iconBgColor }) => {
  return (
    <View style={styles.card}>
      <View style={styles.mainRow}>
        {/* Left Icon Container */}
        <View style={[styles.iconContainer, { backgroundColor: iconBgColor }]}>
          {iconName ? (
            <Ionicons name={iconName} size={34} color="#25D366" />
          ) : (
            <Text style={{ fontSize: 24 }}>{iconText}</Text>
          )}
        </View>

        {/* Middle Content */}
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            {title} {isPremium && <Text style={styles.premiumText}>(Premium)</Text>}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>

        {/* Right Switch */}
        <AppSwitch
          value={value}
          onValueChange={locked ? undefined : onValueChange}
          disabled={locked}
          trackColor={{ false: '#D1D1D6', true: '#FF7A30' }}
          thumbColor={'#fff'}
          ios_backgroundColor="#D1D1D6"
        />
      </View>

      {/* Premium Badge / Locked note & Arrow Footer */}
      <View style={styles.cardFooter}>
        {isPremium ? (
          <View style={styles.premiumBadge}>
            <Text style={styles.badgeText}>
              👑 Premium{locked ? ' · Depends on your plan' : ''}
            </Text>
          </View>
        ) : locked ? (
          <Text style={styles.lockedText}>Depends on your plan</Text>
        ) : (
          <View />
        )}
        {/* Arrow Icon */}
        <Text style={styles.arrowText}>❯</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF9F6',
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  premiumText: {
    color: '#FF7A30',
    fontSize: 13,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 13,
    color: '#8E8E93',
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: '#F2F2F7',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF0E6',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FF7A30',
    fontSize: 12,
    fontWeight: '600',
  },
  arrowText: {
    fontSize: 16,
    color: '#C7C7CC',
    fontWeight: 'bold',
  },
  lockedText: {
    fontSize: 12,
    color: '#8E8E93',
  },
});

export default AppSettings;
