import {StyleSheet, Text, TextInput, View} from 'react-native';
import React, {memo} from 'react';
import Octicons from '@react-native-vector-icons/octicons';
import MaterialIcons from '@react-native-vector-icons/material-icons';
import {colors} from '../../utils/colors';
import {fonts} from '../../utils/fonts';
import {font, heightResponsive, icon} from '../../utils/responsive';

const SimpleTextInput = ({
  placeholder = 'Enter Text',
  color = colors.sucess,
  width = '100%',
  height = icon(45),
  isBorder = true,
  borderColor = colors.border,
  borderRadius = 5,
  backgroundColor = '#fff',
  keyboardType = 'default',
  minLength = 0,
  maxLength = 100,
  value = '',
  setValue,
  hasError = false,
  upperCase = false,
  placeholderTextColor = colors.border,
  fontSize = font(14),
  disabled = false,
  multiline = false,
  autoCapitalize = 'sentences',
  leadingIcon,
}) => {
  return (
    <View
      style={[
        styles.container,
        // Multiline inputs start at the normal height and grow with their text
        // so long values are never cut off.
        multiline
          ? {width: width, minHeight: height, backgroundColor: backgroundColor}
          : {width: width, height: height, backgroundColor: backgroundColor},
        multiline && styles.multilineContainer,
        isBorder && {
          borderWidth: 1,
          borderColor: hasError ? colors.error : borderColor,
          borderRadius: borderRadius,
        },
      ]}>
      {leadingIcon && (
        <MaterialIcons
          name={leadingIcon}
          size={icon(18)}
          color="#777B83"
          style={styles.leadingIcon}
        />
      )}
      <TextInput
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        value={value}
        onChangeText={text => {
          if (upperCase) {
            text = text.toUpperCase();
          }
          if (
            (maxLength == null || text.length <= maxLength) &&
            text.length >= minLength
          )
            setValue(text);
        }}
        maxLength={maxLength ?? undefined}
        style={[
          styles.inputBox,
          {fontSize: fontSize},
          multiline && styles.multilineInputBox,
        ]}
        placeholderTextColor={placeholderTextColor}
        editable={!disabled}
        multiline={multiline}
      />
      {value.length > 0 && (
        <Octicons
          name={hasError ? 'x-circle-fill' : 'check-circle-fill'}
          size={16}
          color={
            value.length > 0 ? (hasError ? colors.error : color) : colors.border
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  inputBox: {
    flex: 1,
    // fontSize: 14,
    fontFamily: fonts.onMedium,
  },
  multilineContainer: {
    paddingLeft: 12,
    paddingRight: 12,
  },
  multilineInputBox: {
    // Same space on all four sides of the text.
    paddingVertical: 12,
    paddingHorizontal: 0,
    textAlignVertical: 'center',
  },
  leadingIcon: {
    marginRight: 12,
  },
});

export default SimpleTextInput;
