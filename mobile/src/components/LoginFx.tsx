import { ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@/components/Icon";
import { ACCENT, BRAND } from "@/lib/brand-colors";

/** Dark "futuristic" login palette built from the AHO brand blue and orange. */
export const FX = {
  bgTop: "#06122F",
  bg: "#0B1B4D",
  bgDeep: "#081440",
  glass: "rgba(255,255,255,0.08)",
  glassFocus: "rgba(255,255,255,0.14)",
  line: "rgba(140,170,255,0.28)",
  text: "#FFFFFF",
  soft: "#8FB4FF",
  muted: "rgba(220,230,255,0.72)",
  danger: "#FF8A80",
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

function useLoop(duration: number, delay = 0, enabled = true) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!enabled) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay, enabled]);
  return v;
}

/** Deep blue backdrop with light rays, a glowing grid and drifting sparks. */
export function FxBackdrop() {
  const reduce = useReduceMotion();
  const pulse = useLoop(4200, 0, !reduce);
  const glow = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 0.7, 0.35] });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: FX.bg }]} />
      <View style={[styles.band, { top: 0, height: "35%", backgroundColor: FX.bgTop, opacity: 0.8 }]} />
      <View style={[styles.band, { bottom: 0, height: "30%", backgroundColor: FX.bgDeep, opacity: 0.9 }]} />
      {[-30, 0, 30].map((r, i) => (
        <Animated.View
          key={r}
          style={[styles.ray, { left: `${20 + i * 30}%`, transform: [{ rotate: `${r / 3}deg` }], opacity: glow }]}
        />
      ))}
      <View style={styles.grid}>
        {Array.from({ length: 7 }).map((_, i) => (
          <View key={`h${i}`} style={[styles.gridH, { top: `${(i / 6) * 100}%`, opacity: 0.1 + i * 0.04 }]} />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <View key={`v${i}`} style={[styles.gridV, { left: `${(i / 8) * 100}%` }]} />
        ))}
      </View>
      <Animated.View style={[styles.floorGlow, { opacity: glow }]} />
      {!reduce && [0, 1, 2, 3, 4, 5].map((i) => <Spark key={i} index={i} />)}
    </View>
  );
}

function Spark({ index }: { index: number }) {
  const t = useLoop(5200 + index * 700, index * 600);
  const y = t.interpolate({ inputRange: [0, 1], outputRange: [0, -220] });
  const o = t.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 1, 0] });
  return (
    <Animated.View
      style={[
        styles.spark,
        {
          left: `${8 + index * 16}%`,
          bottom: `${10 + (index % 3) * 12}%`,
          backgroundColor: index % 2 ? ACCENT : FX.soft,
          opacity: o,
          transform: [{ translateY: y }],
        },
      ]}
    />
  );
}

/** A 3D icon in a glass tile that bobs gently. */
export function FloatingIcon({ source, style, delay = 0, size = 54 }: { source: ImageSourcePropType; style: object; delay?: number; size?: number }) {
  const reduce = useReduceMotion();
  const t = useLoop(3400, delay, !reduce);
  const y = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -10, 0] });
  const r = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["-6deg", "6deg", "-6deg"] });
  return (
    <Animated.View pointerEvents="none" style={[styles.iconTile, { width: size, height: size }, style, { transform: [{ translateY: y }, { rotate: r }] }]}>
      <Image source={source} style={{ width: size * 0.78, height: size * 0.78 }} resizeMode="contain" />
    </Animated.View>
  );
}

/** The original AHO logo on a frosted card, circled by an orbiting light. */
export function LogoOrbit({ width, children }: { width: number; children: ReactNode }) {
  const reduce = useReduceMotion();
  const enter = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const spin = useLoop(5200, 0, !reduce);
  const breathe = useLoop(3000, 0, !reduce);
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 50, useNativeDriver: true }).start();
  }, [enter]);
  const height = width * 0.56;
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const halo = breathe.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 0.9, 0.45] });
  const ring = width * 1.12;
  return (
    <Animated.View style={{ alignItems: "center", justifyContent: "center", opacity: enter, transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}>
      <Animated.View pointerEvents="none" style={[styles.halo, { width: width * 1.05, height: height * 1.1, opacity: halo }]} />
      <Animated.View
        pointerEvents="none"
        style={[styles.orbit, { width: ring, height: ring, transform: [{ scaleY: height / ring + 0.08 }, { rotate }] }]}
      >
        <View style={styles.orbitDot} />
      </Animated.View>
      <View style={[styles.logoCard, { width, height }]}>{children}</View>
    </Animated.View>
  );
}

/** Glass input that lights up while focused. */
export function GlassField(props: {
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboard?: "email-address" | "default";
  compact?: boolean;
}) {
  const [hidden, setHidden] = useState(true);
  const focus = useRef(new Animated.Value(0)).current;
  const to = (v: number) => Animated.timing(focus, { toValue: v, duration: 220, useNativeDriver: false }).start();
  const borderColor = focus.interpolate({ inputRange: [0, 1], outputRange: [FX.line, ACCENT] });
  const backgroundColor = focus.interpolate({ inputRange: [0, 1], outputRange: [FX.glass, FX.glassFocus] });
  return (
    <View style={{ marginBottom: props.compact ? 8 : 12 }}>
      <Text style={styles.label}>{props.label}</Text>
      <Animated.View style={[styles.inputWrap, { borderColor, backgroundColor, height: props.compact ? 46 : 52 }]}>
        <MaterialCommunityIcons name={props.icon} size={19} color={FX.soft} />
        <TextInput
          value={props.value}
          onChangeText={props.onChange}
          onFocus={() => to(1)}
          onBlur={() => to(0)}
          placeholder={props.placeholder}
          placeholderTextColor="rgba(200,215,255,0.5)"
          secureTextEntry={props.secure && hidden}
          keyboardType={props.keyboard ?? "default"}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={props.label}
          style={[styles.input, { textAlign: "left", writingDirection: "ltr" }]}
        />
        {props.secure && (
          <Pressable onPress={() => setHidden((v) => !v)} hitSlop={10} accessibilityLabel="إظهار كلمة المرور">
            <MaterialCommunityIcons name={hidden ? "eye-outline" : "eye-off-outline"} size={19} color={FX.soft} />
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

/** Blue→orange glowing button with a light sweep passing across it. */
export function GlowButton({ title, onPress, loading }: { title: string; onPress: () => void; loading?: boolean }) {
  const reduce = useReduceMotion();
  const sweep = useLoop(2600, 900, !reduce);
  const [w, setW] = useState(300);
  const x = sweep.interpolate({ inputRange: [0, 1], outputRange: [-120, w + 40] });
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={({ pressed }) => [styles.btn, loading && { opacity: 0.7 }, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <View style={styles.btnOrange} />
      <View style={styles.btnBlend} />
      {!reduce && <Animated.View pointerEvents="none" style={[styles.shine, { transform: [{ translateX: x }, { skewX: "-20deg" }] }]} />}
      {loading && <ActivityIndicator color="#fff" size="small" />}
      <Text style={styles.btnText}>{title}</Text>
    </Pressable>
  );
}

/** A courier with a light trail that rides across the bottom now and then. */
export function CourierPass({ source, width }: { source: ImageSourcePropType; width: number }) {
  const reduce = useReduceMotion();
  const t = useLoop(7000, 1500, !reduce);
  if (reduce) return null;
  const x = t.interpolate({ inputRange: [0, 0.55, 1], outputRange: [width + 80, -120, -120] });
  return (
    <Animated.View pointerEvents="none" style={[styles.courier, { transform: [{ translateX: x }] }]}>
      <Image source={source} style={{ width: 56, height: 56 }} resizeMode="contain" />
      <View style={styles.trail} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: { position: "absolute", left: 0, right: 0 },
  ray: { position: "absolute", top: -40, width: 70, height: "70%", backgroundColor: "rgba(80,130,255,0.12)", borderRadius: 40 },
  grid: { position: "absolute", left: 0, right: 0, bottom: 0, height: "26%", opacity: 0.6 },
  gridH: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "#4C7DFF" },
  gridV: { position: "absolute", top: 0, bottom: 0, width: 1, backgroundColor: "rgba(76,125,255,0.18)" },
  floorGlow: { position: "absolute", bottom: -60, alignSelf: "center", width: "120%", height: 140, borderRadius: 200, backgroundColor: "rgba(27,63,174,0.55)" },
  spark: { position: "absolute", width: 4, height: 4, borderRadius: 2 },
  iconTile: {
    position: "absolute", borderRadius: 16, alignItems: "center", justifyContent: "center",
    backgroundColor: "rgba(120,160,255,0.14)", borderWidth: 1, borderColor: "rgba(160,190,255,0.35)",
    shadowColor: "#4C7DFF", shadowOpacity: 0.6, shadowRadius: 14, elevation: 6,
  },
  halo: { position: "absolute", borderRadius: 30, backgroundColor: "rgba(255,149,0,0.22)" },
  orbit: { position: "absolute", borderRadius: 999, borderWidth: 1.5, borderColor: "rgba(255,170,60,0.55)" },
  orbitDot: { position: "absolute", top: -5, alignSelf: "center", width: 10, height: 10, borderRadius: 5, backgroundColor: ACCENT, shadowColor: ACCENT, shadowOpacity: 1, shadowRadius: 10, elevation: 8 },
  logoCard: {
    borderRadius: 22, backgroundColor: "rgba(255,255,255,0.94)", alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(170,200,255,0.9)", overflow: "hidden",
    shadowColor: "#5B8CFF", shadowOpacity: 0.8, shadowRadius: 22, elevation: 12,
  },
  label: { fontSize: 13, fontWeight: "700", color: FX.text, marginBottom: 6, textAlign: "right" },
  inputWrap: { flexDirection: "row-reverse", alignItems: "center", gap: 10, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 15, color: FX.text, paddingVertical: 0 },
  btn: {
    height: 54, borderRadius: 27, backgroundColor: BRAND, overflow: "hidden", flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8,
    borderWidth: 1, borderColor: "rgba(170,200,255,0.6)", shadowColor: ACCENT, shadowOpacity: 0.7, shadowRadius: 18, elevation: 10,
  },
  btnOrange: { position: "absolute", top: 0, bottom: 0, left: 0, width: "38%", backgroundColor: ACCENT },
  btnBlend: { position: "absolute", top: 0, bottom: 0, left: "28%", width: "22%", backgroundColor: "#7F68A0", opacity: 0.85 },
  shine: { position: "absolute", top: -10, bottom: -10, left: 0, width: 46, backgroundColor: "rgba(255,255,255,0.35)" },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  courier: { position: "absolute", bottom: 14, left: 0, flexDirection: "row", alignItems: "center" },
  trail: { width: 90, height: 3, borderRadius: 2, backgroundColor: ACCENT, opacity: 0.6, marginStart: -4 },
});
