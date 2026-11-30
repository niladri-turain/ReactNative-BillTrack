import {
  Image,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {fonts} from '../../utils/fonts';
import Lucide from '@react-native-vector-icons/lucide';
import {colors} from '../../utils/colors';
import AntDesign from '@react-native-vector-icons/ant-design';
import {API_URL} from '../../utils/config';
import {SlideOutDown} from 'react-native-reanimated';
import {font, gap} from '../../utils/responsive';

// The name always takes up two lines so every card in a row has the same height,
// whether the name is short (one line) or long (two lines with ellipsis).
const TITLE_FONT_SIZE = font(12);
const TITLE_LINE_HEIGHT = Math.round(TITLE_FONT_SIZE * 1.35);
const titleSizeStyle = {
  fontSize: TITLE_FONT_SIZE,
  lineHeight: TITLE_LINE_HEIGHT,
  height: TITLE_LINE_HEIGHT * 2,
};

const ProductCard = memo(
  ({
    width = 113,
    item,
    handleLongPress = () => {},
    editFunction = () => {},
  }) => {
    const PADDING = 8;
    const [imageFailed, setImageFailed] = useState(false);
    useEffect(() => {
      setImageFailed(false);
    }, [item?.logo, item?.image]);
    const {imageHeight, buttonSize, iconSize, bottomMarginTop} = useMemo(() => {
      const imageWidth = width - PADDING * 2;
      return {
        imageHeight: (imageWidth * 3) / 4,
        buttonSize: width * 0.177,
        iconSize: width * 0.088,
        bottomMarginTop: width * 0.08,
      };
    }, [width]);

    return (
      // The whole card opens the edit popup, not only the small edit icon.
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.container, {width: width}]}
        onPress={editFunction}
        onLongPress={handleLongPress}>
        <View style={{width: '100%'}}>
          <Image
            style={[styles.image, {height: imageHeight}]}
            onError={() => setImageFailed(true)}
            source={
              imageFailed
                ? require('./../../../asset/images/emptyimg.jpg')
                : (() => {
                const imgPath = item?.logo || item?.image;
                if (!imgPath)
                  return require('./../../../asset/images/emptyimg.jpg');

                let uri = imgPath;
                if (uri.includes('http')) {
                  // Fix double prefix/nested http
                  const parts = uri.split('http');
                  uri = 'http' + parts[parts.length - 1];
                  // Upgrade to https for iOS compatibility
                  uri = uri.replace('http://', 'https://');
                } else {
                  // Fallback for relative paths
                  // Use 'logo' folder if it came from master, otherwise 'product'
                  const folder = item?.logo ? 'logo' : 'product';
                  uri = `${API_URL}files/${folder}/${uri}`;
                }
                // Encode spaces and special characters in URL
                return {uri: uri.replace(/ /g, '%20')};
              })()
            }
            resizeMode="cover"
          />
        </View>
        <View style={{height: 5}} />
        <Text
          style={[styles.titleText, titleSizeStyle]}
          numberOfLines={2}>
          {item?.name || item?.title}
        </Text>
        <View style={[styles.bottomContainer, {marginTop: bottomMarginTop}]}>
          <Text style={[styles.priceText, {fontSize: font(12)}]}>
            ₹{item.price ? item.price : 'NA'}
          </Text>
          <TouchableOpacity
            onPress={editFunction}
            style={[
              styles.buttonIcon,
              {
                width: buttonSize,
                height: buttonSize,
                borderRadius: buttonSize * 0.15,
              },
            ]}>
            <AntDesign name="edit" color={colors.sucess} size={iconSize} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between'
  },
  image: {
    width: '100%',
    borderRadius: 8,
  },
  titleText: {
    fontSize: 12,
    fontFamily: fonts.inMedium,
    color: '#000',
    width: '100%',
    textAlign: 'center',
  },
  bottomContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: gap(15),
  },
  priceText: {
    fontSize: font(12),
    fontFamily: fonts.inBold,
    color: '#000',
  },
  buttonIcon: {
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.sucess + 20,
    borderRadius: 3,
  },
  countContainer: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 26 / 2,
    right: -5,
    top: -5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.sucess,
  },
  countText: {
    fontSize: 12,
    fontFamily: fonts.inBold,
    color: '#fff',
  },
});

export default ProductCard;
