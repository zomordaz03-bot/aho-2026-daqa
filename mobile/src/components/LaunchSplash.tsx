import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { lightTheme } from "@/lib/theme";

const POSTER = require("../../assets/logo-tight.webp");
const VIDEO = require("../../assets/launch.mp4");

/** A bundled cold-launch cover, independent of the router or connectivity. */
export function LaunchSplash({ onFinished }: { onFinished: () => void }) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const opacity = useRef(new Animated.Value(1)).current;
  const finished = useRef(false);
  const mounted = useRef(true);
  const finish = useCallback(() => {
    if (finished.current || !mounted.current) return;
    finished.current = true;
    if (reduceMotion) {
      onFinished();
      return;
    }
    Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
      if (mounted.current) onFinished();
    });
  }, [onFinished, opacity, reduceMotion]);

  useEffect(() => {
    mounted.current = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted.current) setReduceMotion(value);
    }).catch(() => { if (mounted.current) setReduceMotion(false); });
    // Decoder/accessibility failures must never strand the customer at launch.
    const timeout = setTimeout(finish, 8000);
    return () => {
      mounted.current = false;
      clearTimeout(timeout);
      opacity.stopAnimation();
    };
  }, [finish, opacity]);

  useEffect(() => {
    if (reduceMotion !== true) return;
    const timer = setTimeout(finish, 250);
    return () => clearTimeout(timer);
  }, [reduceMotion, finish]);

  return (
    <Animated.View
      style={[styles.cover, { opacity }]}
      onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}
      accessibilityViewIsModal
      importantForAccessibility="yes"
      accessibilityLabel="AHO"
    >
      <StatusBar hidden />
      <View style={styles.poster}>
        <Image source={POSTER} contentFit="contain" allowDownscaling={false} transition={0} style={styles.logo} />
      </View>
      {reduceMotion === false && (
        <VideoGuard onError={finish}>
          <LaunchVideo onFinished={finish} />
        </VideoGuard>
      )}
    </Animated.View>
  );
}

/** Any native video failure silently skips to the app instead of the crash screen. */
class VideoGuard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function LaunchVideo({ onFinished }: { onFinished: () => void }) {
  const player = useVideoPlayer(VIDEO, (instance) => {
    instance.loop = false;
    instance.muted = true;
    instance.audioMixingMode = "mixWithOthers";
    instance.staysActiveInBackground = false;
    instance.showNowPlayingNotification = false;
  });

  useEffect(() => {
    let alive = true;
    // The native player can be released before these calls land; never let that crash startup.
    const safe = (fn: () => void) => {
      if (!alive) return;
      try { fn(); } catch { /* player already released */ }
    };
    const play = () => safe(() => {
      if (AppState.currentState === "active" && player.status === "readyToPlay") player.play();
    });
    const done = () => { if (alive) { alive = false; onFinished(); } };
    const ended = player.addListener("playToEnd", done);
    const status = player.addListener("statusChange", ({ status }) => {
      if (status === "error") done();
      if (status === "readyToPlay") play();
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") play();
      else safe(() => player.pause());
    });
    let initialError = false;
    try { initialError = player.status === "error"; } catch { initialError = true; }
    if (initialError) done();
    else play();
    return () => {
      alive = false;
      ended.remove();
      status.remove();
      appState.remove();
      // Unmount releases the player itself; pausing a released player throws natively.
    };
  }, [player, onFinished]);

  return (
    <View pointerEvents="none" style={styles.media}>
      <VideoView
        player={player}
        style={styles.media}
        contentFit="contain"
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
        allowsVideoFrameAnalysis={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: lightTheme.colors.surface, zIndex: 1000, elevation: 1000 },
  media: { ...StyleSheet.absoluteFillObject, backgroundColor: lightTheme.colors.surface },
  poster: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: lightTheme.colors.surface },
  logo: { width: 260, height: 260, maxWidth: "80%" },
});