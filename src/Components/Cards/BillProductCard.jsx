import {
  Image,
  Pressable,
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
import {API_URL} from '../../utils/config';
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

const BillProductCard = memo(
  ({width = 113, item, setQuantity, setTotalPrice, hasHsnError = false}) => {
    const PADDING = 8;
    const [count, setCount] = useState(item?.count || 0);
    const [imageFailed, setImageFailed] = useState(false);

    useMemo(() => {
      imageWidth = width - PADDING * 2;
      imageHeight = (imageWidth * 3) / 4;
      buttonSize = width * 0.177;
      iconSize = width * 0.088;
      bottomMarginTop = width * 0.08;
    }, [width]);

    const increaseDecrease = useCallback(
      way => {
        const isIncrease = way === 'increase';

        if (isIncrease) {
          item.count = (item.count || 0) + 1;
          setCount(prev => {
            // if (prev === 0) {
            //   setQuantity(q => q + 1);
            // }
            return prev + 1;
          });
          setQuantity(q => q + 1);
          setTotalPrice(prev => prev + new Number(item.price));
        } else {
          if (item.count > 0) {
            item.count -= 1;
            setCount(prev => {
              const newCount = prev - 1;
              // if (newCount === 0) {
              //   setQuantity(q => q - 1);
              // }
              setTotalPrice(p => p - new Number(item.price));
              return newCount;
            });
            setQuantity(q => q - 1);
          }
        }
      },
      [item, setQuantity, setTotalPrice],
    );

    useEffect(() => {
      setCount(item?.count || 0);
    }, [item?.count]);

    useEffect(() => {
      setImageFailed(false);
    }, [item?.logo, item?.image]);

    return (
      <View
        style={[
          styles.container,
          {width: width},
          hasHsnError && styles.errorBorder,
        ]}>
        <TouchableOpacity
          style={{width: '100%'}}
          onPress={() => increaseDecrease('increase')}
          onLongPress={() => {
            ToastAndroid.show('Long Press', ToastAndroid.SHORT);
          }}>
          <Image
            style={[styles.image, {height: imageHeight}]}
            onError={() => setImageFailed(true)}
            source={
              imageFailed
                ? require('./../../../asset/images/emptyimg.jpg')
                : item?.logo || item?.image
                ? (() => {
                    let uri = String(item?.logo || item?.image).trim();
                    if (uri.startsWith('http')) {
                      // Fix double prefix and upgrade to https
                      const parts = uri.split('http');
                      uri = 'http' + parts[parts.length - 1];
                      uri = uri.replace('http://', 'https://');
                    } else {
                      // Create Bill uses business products from product/all.
                      // Their logo filenames are served from the product folder.
                      uri = `${API_URL}files/product/${uri}`;
                    }
                    return {uri};
                  })()
                : require('./../../../asset/images/emptyimg.jpg')
            }
            resizeMode="cover"
          />
        </TouchableOpacity>
        <View style={{height: 5}} />
        <Text
          style={[styles.titleText, titleSizeStyle]}
          numberOfLines={2}>
          {item?.name}
        </Text>
        <View style={[styles.bottomContainer, {marginTop: bottomMarginTop}]}>
          <Text style={[styles.priceText, {fontSize: font(12)}]}>
            ₹{item.price}
          </Text>
          <TouchableOpacity
            onPress={() => increaseDecrease('descrease')}
            style={[
              styles.buttonIcon,
              {
                width: buttonSize,
                height: buttonSize,
                borderRadius: buttonSize * 0.15,
              },
            ]}>
            <Lucide name="minus" color={'#fff'} size={iconSize} />
          </TouchableOpacity>
        </View>
        {count > 0 && (
          <View style={styles.countContainer}>
            <Text style={styles.countText}>{count}</Text>
          </View>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
  },
  errorBorder: {
    borderWidth: 1.5,
    borderColor: colors.error,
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
    backgroundColor: colors.error,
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

export default BillProductCard;
