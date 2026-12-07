import {Alert, Platform, ToastAndroid} from 'react-native';

// ToastAndroid does nothing on iOS, so show an alert there instead.
// Options:
//   long: use ToastAndroid.LONG on Android.
//   afterModal: on iOS, wait for a native screen that is closing (e.g. the
//     Razorpay checkout) to finish, otherwise iOS silently drops the alert.
export const showToast = (message, {long = false, afterModal = false} = {}) => {
  if (!message) return;
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, long ? ToastAndroid.LONG : ToastAndroid.SHORT);
  } else if (afterModal) {
    setTimeout(() => Alert.alert(message), 700);
  } else {
    Alert.alert(message);
  }
};
