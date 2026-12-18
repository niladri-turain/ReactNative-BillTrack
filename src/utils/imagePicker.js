import {Platform} from 'react-native';
import ImageCropPicker from 'react-native-image-crop-picker';

/**
 * Pick a photo and crop it.
 *
 * Android's native cropper (uCrop) cannot read formats such as WebP and fails
 * with "Cannot find image data". Picking without cropping first makes the
 * library convert those photos to JPEG, and the JPEG is then cropped.
 */
export const pickCroppedImage = async options => {
  if (Platform.OS !== 'android') {
    return ImageCropPicker.openPicker({...options, cropping: true});
  }
  const picked = await ImageCropPicker.openPicker({
    mediaType: options.mediaType || 'photo',
    cropping: false,
  });
  return ImageCropPicker.openCropper({...options, path: picked.path});
};

export const isPickerCancelled = error => error?.code === 'E_PICKER_CANCELLED';

/**
 * FormData file part for a picked image. iOS can return no filename, or the
 * original ".HEIC" one for a JPEG, so the name is always built from the type.
 */
export const toUploadFile = image => {
  const type = image.mime || 'image/jpeg';
  const extension = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
  const random = Math.random().toString(36).substring(2, 9);
  return {uri: image.path, type, name: `${Date.now()}_${random}.${extension}`};
};
