import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { motion } from "@/lib/design-tokens";

type PressableScaleProps = Omit<PressableProps, "style"> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children: ReactNode;
};

/** Pressable wrapper that scales gently to 98% on press using the native driver. */
export function PressableScale({ style, scaleTo = motion.pressScale, onPressIn, onPressOut, children, ...rest }: PressableScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animate = (toValue: number) => {
    Animated.timing(scale, {
      toValue,
      duration: motion.press,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        animate(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        animate(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Gentle 220ms fade-in for Home sections after loading finishes. */
export function FadeInSection({ ready = true, style, children }: { ready?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const opacity = useRef(new Animated.Value(ready ? 1 : 0)).current;

  useEffect(() => {
    if (!ready) return;
    Animated.timing(opacity, {
      toValue: 1,
      duration: motion.fade,
      useNativeDriver: true,
    }).start();
  }, [ready, opacity]);

  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}