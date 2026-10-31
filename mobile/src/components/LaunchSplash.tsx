import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Image, StyleSheet, View } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { lightTheme } from "@/lib/theme";

const POSTER = require("../../assets/launch-poster.png");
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
      <Image source={POSTER} resizeMode="contain" style={styles.media} />
      {reduceMotion === false && <LaunchVideo onFinished={finish} />}
    </Animated.View>
  );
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
    const play = () => {
      if (AppState.currentState === "active" && player.status === "readyToPlay") player.play();
    };
    const ended = player.addListener("playToEnd", onFinished);
    const status = player.addListener("statusChange", ({ status }) => {
      if (status === "error") onFinished();
      if (status === "readyToPlay") play();
    });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") play();
      else player.pause();
    });
    if (player.status === "error") onFinished();
    else play();
    return () => {
      ended.remove();
      status.remove();
      appState.remove();
      player.pause();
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
});