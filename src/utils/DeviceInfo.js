import {Platform} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import DeviceInfo from 'react-native-device-info';

// On iOS getToken() throws until APNs is set up (push capability + APNs key),
// and always on the simulator. A missing token must not block login.
const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms),
    ),
  ]);

const getFcmToken = async () => {
  try {
    if (Platform.OS === 'ios' && !messaging().isDeviceRegisteredForRemoteMessages) {
      await withTimeout(messaging().registerDeviceForRemoteMessages(), 5000);
    }
    return await withTimeout(messaging().getToken(), 5000);
  } catch (error) {
    console.warn('FCM token unavailable:', error?.message);
    return '';
  }
};

export const getDeviceDetails = async () => {
  const fcmToken = await getFcmToken();

  const [deviceType, deviceModel, deviceName, deviceUniqueKey] =
    await Promise.all([
      DeviceInfo.getDeviceType(),
      DeviceInfo.getModel(),
      DeviceInfo.getDeviceName(),
      DeviceInfo.getUniqueId(),
    ]);

  return {
    fcmToken,
    deviceModel,
    deviceName,
    deviceUniqueKey,
    deviceType,
  };
};
