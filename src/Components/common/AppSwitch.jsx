import React, {useEffect, useRef} from 'react';
import {Animated, Platform, Pressable, StyleSheet, Switch} from 'react-native';

// Android keeps the native Material switch. On iOS the native switch uses the
// large iOS 26 "Liquid Glass" style, so we draw an Android-looking switch
// instead to keep both platforms the same.
const TRACK_WIDTH = 34;
const TRACK_HEIGHT = 14;
const THUMB_SIZE = 20;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE + 2;

const AppSwitch = ({
  value = false,
  onValueChange,
  disabled = false,
  trackColor = {false: '#D1D1D6', true: '#FF7A30'},
  thumbColor = '#fff',
  style,
  ...rest
}) => {
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    if (Platform.OS === 'android') return;
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [progress, value]);

  if (Platform.OS === 'android') {
    return (
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={trackColor}
        thumbColor={thumbColor}
        style={style}
        {...rest}
      />
    );
  }

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, THUMB_TRAVEL],
  });
  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [trackColor?.false ?? '#D1D1D6', trackColor?.true ?? '#FF7A30'],
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{checked: value, disabled}}
      disabled={disabled || !onValueChange}
      onPress={() => onValueChange?.(!value)}
      hitSlop={10}
      style={[styles.container, style]}>
      <Animated.View style={[styles.track, {backgroundColor}]} />
      <Animated.View
        style={[
          styles.thumb,
          {backgroundColor: thumbColor, transform: [{translateX}]},
        ]}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: TRACK_WIDTH + 2,
    height: THUMB_SIZE + 4,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: 1,
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 1.5,
    shadowOffset: {width: 0, height: 1},
    elevation: 2,
  },
});

export default AppSwitch;
