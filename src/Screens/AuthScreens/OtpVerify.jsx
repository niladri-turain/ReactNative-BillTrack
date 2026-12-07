import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {KeyboardAwareScrollView} from 'react-native-keyboard-aware-scroll-view';

// iOS: KeyboardAvoidingView (padding) shrinks the screen to the space above
// the keyboard like Android's adjustResize, and a plain ScrollView avoids
// KeyboardAwareScrollView's extra inset + auto-scroll that lifted the
// screen far too high. Android keeps KeyboardAwareScrollView as before.
const KeyboardScroll =
  Platform.OS === 'ios' ? ScrollView : KeyboardAwareScrollView;
import {AuthLayout} from './../Layout/index';
import {showToast} from '../../utils/toast';
import {fonts} from '../../utils/fonts';
import {colors} from '../../utils/colors';
import {useEffect, useRef, useState} from 'react';
import {StackActions, useNavigation, useRoute} from '@react-navigation/native';
import {font, gap, icon, margin, widthResponsive} from '../../utils/responsive';
import {authService} from '../../Services/AuthService';
import {useAuth} from '../../Contexts/AuthContext';
import {businessService} from '../../Services/BusinessService';
import {getDeviceDetails} from '../../utils/DeviceInfo';
import {CommonModal} from '../../Components';
import {
  startOtpSmsConsent,
  stopOtpSmsConsent,
  subscribeToOtp,
} from '../../utils/OtpSmsConsent';

const OtpVerify = () => {
  const {login, setBusinessData, authToken} = useAuth();
  const navigation = useNavigation();
  const route = useRoute();
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(90);
  const otpRef = useRef([]);
  const {mobile} = route.params;
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const [isModal, setIsModal] = useState(false);
  const [device, setDevice] = useState({});

  const formatTime = seconds => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const validateOtp = async ({parameterOtp = null}) => {
    try {
      setIsLoading(true);
      const newOtp = parameterOtp || otp.join('');
      if (newOtp.length !== 4) return;
      const deviceInfo = await getDeviceDetails();
      const data = await authService.validateOtp(mobile, newOtp, deviceInfo);
      if (data?.status) {
        await login(data?.token, data?.data);
        if (data?.data?.businessId) {
          const businessData = await businessService.getBusiness(data?.token);
          setBusinessData(businessData?.data);
        }
      } else {
        if (data?.type === 'ALREADY_LOGGED_IN') {
          showToast(data?.message);
          setDevice(data?.device);
          setIsModal(true);
          return;
        }
        setOtp(['', '', '', '']);
        otpRef.current[0].focus();
        showToast(data?.message);
        return;
      }
    } catch (error) {
      showToast('Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      if (timer > 0) return;
      if (Platform.OS === 'android') await startOtpSmsConsent();
      const data = await authService.login(mobile);
      if (data?.status) {
        setTimer(90);
        showToast(data?.message);
      } else {
        showToast(data?.message);
      }
    } catch (error) {
      showToast('Something went wrong');
    }
  };

  const handleChange = async (value, index) => {
    const newOtp = [...otp];
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length > 1) {
      newOtp.fill('');
      digits.split('').forEach((digit, digitIndex) => {
        newOtp[digitIndex] = digit;
      });
    } else {
      newOtp[index] = digits;
    }
    setOtp(newOtp);
    if (digits.length === 1 && digits !== '' && index < 3) {
      otpRef.current[index + 1].focus();
    }
    const newOtpString = newOtp.join('');
    if (newOtpString.length === 4) {
      await validateOtp({parameterOtp: newOtpString});
    }
  };

  const handleSwitchDevice = async () => {
    try {
      setIsSwitchLoading(true);
      const deviceDetails = await getDeviceDetails();
      const data = await authService.removeDeviceAndRelogin({
        fcmToken: deviceDetails?.fcmToken,
        deviceType: deviceDetails?.deviceType,
        deviceModel: deviceDetails?.deviceModel,
        deviceName: deviceDetails?.deviceName,
        deviceUniqueKey: deviceDetails?.deviceUniqueKey,
        phone: mobile,
        otp: otp.join(''),
        token: authToken,
      });
      if (data?.status) {
        await login(data?.token, data?.user);
        setBusinessData(data?.business);
      }
    } catch (error) {
    } finally {
      setIsSwitchLoading(false);
    }
  };

  useEffect(() => {
    setTimeout(() => {
      otpRef.current[0].focus();
    }, 200);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToOtp(code => {
      setOtp(code.split(''));
      validateOtp({parameterOtp: code});
    });

    return () => {
      unsubscribe();
      stopOtpSmsConsent();
    };
  }, []);

  useEffect(() => {
    if (timer > 0) {
      setTimeout(() => {
        setTimer(timer - 1);
      }, 1000);
    }
  }, [timer]);

  // iOS: once the keyboard is up, scroll just enough to show the button
  // above it (same as Android).
  const keyboardScrollRef = useRef(null);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      keyboardScrollRef.current?.scrollToEnd({animated: true});
    });
    return () => sub.remove();
  }, []);

  return (
    <AuthLayout>
      <KeyboardAvoidingView
        style={{flex: 1}}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        <KeyboardScroll
          ref={keyboardScrollRef}
          style={{flex: 1}}
          contentContainerStyle={styles.container}
          enableOnAndroid
          extraScrollHeight={20}
          keyboardOpeningTime={0}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <Image
            style={styles.image}
            resizeMode="contain"
            source={require('./../../../asset/images/verify-otp.png')}
          />
          <View style={styles.topTextContainer}>
            <Text style={styles.titleText}>Verify Your Mobile Number</Text>
            <Text style={styles.descText} numberOfLines={2}>
              Enter the OTP sent to{' '}
              <Text style={styles.innerDescText}>+91 {mobile}</Text> to verify
              and access your account securely.
            </Text>
          </View>
          <View style={styles.otpParent}>
            <Text style={styles.otpText}>Enter Your OTP</Text>
            <View style={styles.otpContainer}>
              {otp.map((value, index) => (
                <View
                  key={index}
                  style={[
                    styles.otpBox,
                    value !== '' && {
                      backgroundColor: colors.primary,
                    },
                  ]}>
                  <TextInput
                    ref={ref => (otpRef.current[index] = ref)}
                    value={value}
                    keyboardType="numeric"
                    maxLength={index === 0 ? 4 : 1}
                    autoComplete={index === 0 ? 'sms-otp' : 'off'}
                    textContentType={index === 0 ? 'oneTimeCode' : 'none'}
                    style={[
                      styles.otpInput,
                      value !== '' && {
                        color: '#ffffff',
                      },
                    ]}
                    selectionColor={value !== '' ? '#ffffff' : colors.primary}
                    onChangeText={text => {
                      handleChange(text, index);
                    }}
                    onKeyPress={e => {
                      if (
                        e.nativeEvent.key === 'Backspace' &&
                        index > 0 &&
                        value === ''
                      ) {
                        otpRef.current[index - 1].focus();
                      }
                    }}
                  />
                </View>
              ))}
            </View>
          </View>
          <View style={styles.bottomContainer}>
            <Text style={styles.bottomText}>Didn’t receive the OTP?</Text>
            <View style={styles.resendContainer}>
              <Text style={styles.resendText}>Resend in</Text>
              <TouchableOpacity onPress={handleResendOtp} disabled={timer > 0}>
                <Text style={styles.timeText}>
                  {timer > 0 ? formatTime(timer) : 'Resend'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          {/* <TouchableOpacity
            style={styles.button}
            onPress={validateOtp}
            disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.buttonText}>VERIFY OTP</Text>
            )}
          </TouchableOpacity> */}
        </KeyboardScroll>
      </KeyboardAvoidingView>
      <CommonModal visible={isModal}>
        <View style={styles.modelCard}>
          <Text style={styles.name}>Already logged in</Text>

          <Text style={styles.modelText}>
            Device: <Text style={styles.bold}>{device.deviceName}</Text>
          </Text>

          <Text style={styles.modelText}>
            Model: <Text style={styles.bold}>{device.deviceModel}</Text>
          </Text>

          <Text style={styles.modelText}>
            You are currently logged in on this device.
          </Text>

          <View style={styles.buttons}>
            <TouchableOpacity
              style={styles.logoutBtn}
              disabled={isSwitchLoading}
              onPress={() =>
                navigation.dispatch(StackActions.replace('Login'))
              }>
              <Text style={styles.btnText}>Go Back</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.stayBtn}
              disabled={isSwitchLoading}
              onPress={handleSwitchDevice}>
              {isSwitchLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.btnText}>Switch to This Device</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CommonModal>
    </AuthLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: gap(15),
  },
  image: {
    width: icon(230),
    height: icon(230),
  },
  topTextContainer: {
    width: '80%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: gap(10),
  },
  titleText: {
    fontSize: font(24),
    fontFamily: fonts.onSemiBold,
    color: '#000',
    textAlign: 'center',
  },
  descText: {
    fontSize: font(14),
    fontFamily: fonts.onMedium,
    color: '#000',
    textAlign: 'center',
    width: widthResponsive(300),
  },
  innerDescText: {
    fontSize: font(14),
    fontFamily: fonts.onSemiBold,
    color: colors.primary,
  },
  otpParent: {
    marginVertical: margin(10),
    gap: gap(15),
  },
  otpText: {
    fontSize: font(12),
    fontFamily: fonts.onSemiBold,
    color: colors.primary,
    textAlign: 'center',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: gap(15),
  },
  otpBox: {
    width: icon(50),
    height: icon(50),
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpInput: {
    width: '100%',
    height: '100%',
    fontSize: font(20),
    fontFamily: fonts.onSemiBold,
    color: colors.primary,
    textAlign: 'center',
  },
  bottomContainer: {
    alignItems: 'center',
  },
  bottomText: {
    fontSize: font(14),
    fontFamily: fonts.onRegular,
    textAlign: 'center',
  },
  resendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap(5),
  },
  resendText: {
    fontSize: font(14),
    fontFamily: fonts.onRegular,
    textAlign: 'center',
  },
  timeText: {
    fontSize: font(14),
    fontFamily: fonts.onSemiBold,
    textAlign: 'center',
    color: colors.primary,
  },
  button: {
    width: 150,
    height: 45,
    borderRadius: 5,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: margin(5),
  },
  buttonText: {
    fontSize: font(16),
    fontFamily: fonts.onSemiBold,
    color: '#ffffff',
  },
  modelCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    elevation: 3,
  },

  modelText: {
    fontSize: 14,
    marginBottom: 4,
    color: '#444',
  },

  name: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },

  bold: {
    fontWeight: '700',
  },

  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },

  logoutBtn: {
    backgroundColor: 'red',
    padding: 10,
    flex: 1,
    borderRadius: 8,
    marginRight: 8,
  },

  stayBtn: {
    backgroundColor: 'green',
    padding: 10,
    flex: 1,
    borderRadius: 8,
  },

  btnText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: '600',
  },
});

export default OtpVerify;
