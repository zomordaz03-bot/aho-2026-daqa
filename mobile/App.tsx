/**
 * AHO — All Home Order
 * Native client shell.
 *
 * Owns app lifecycle, navigation history parity, safe-area handling and
 * network failure states. The presentation layer is the AHO interface itself,
 * so behaviour stays identical across web and mobile by construction.
 *
 * Cold-start strategy:
 *  1. The native splash stays visible until the web app reports first paint,
 *     so the user never sees a white WebView or a double loading screen.
 *  2. The WebView keeps its HTTP cache warm (`cacheEnabled` + `LOAD_DEFAULT`),
 *     so repeat launches serve the shell from disk.
 *  3. Web fonts load non-blocking, so text paints immediately instead of
 *     waiting on Google Fonts.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  RefreshControl,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import Constants from "expo-constants";
import { WebView, type WebViewNavigation } from "react-native-webview";

const WEB_URL =
  (Constants.expoConfig?.extra as { webUrl?: string } | undefined)?.webUrl ??
  "https://aho-2026-daqa.lovable.app";

const BRAND = "#1D4ED8";
const ACCENT = "#F59E0B";

/** Hard ceiling for the splash, so a dead network never traps the user. */
const SPLASH_TIMEOUT_MS = 6000;

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions?.({ duration: 250, fade: true });

/**
 * Runs before the page scripts. Keeps the WebView visually identical to the
 * website: same web fonts, same text rendering, and real safe-area insets so
 * backgrounds bleed edge-to-edge while content stays clear of the notch.
 */
function buildInjectedJS(insets: {
  top: number;
  bottom: number;
  left: number;
  right: number;
}) {
  return `(function () {
  if (window.__ahoBridge) { return true; }
  window.__ahoBridge = true;
  var d = document;

  function post(payload) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(payload)); } catch (e) {}
  }

  // 1) Viewport: full-screen, notch aware, no zoom-on-focus.
  var vp = d.querySelector('meta[name="viewport"]');
  if (!vp) { vp = d.createElement('meta'); vp.setAttribute('name','viewport'); d.head.appendChild(vp); }
  vp.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover');

  // 2) Fonts: preconnect early, load the stylesheet non-blocking so the first
  //    paint is never held back by the font request.
  [['https://fonts.googleapis.com', null], ['https://fonts.gstatic.com', 'anonymous']].forEach(function (p) {
    var el = d.createElement('link');
    el.rel = 'preconnect'; el.href = p[0];
    if (p[1]) el.crossOrigin = p[1];
    d.head.appendChild(el);
  });
  var font = d.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap';
  font.media = 'print';
  font.onload = function () { this.media = 'all'; };
  d.head.appendChild(font);

  // 3) Native-parity CSS: text rendering + safe-area padding variables.
  var css = d.createElement('style');
  css.id = 'aho-native-bridge';
  css.textContent = [
    ':root{',
      '--aho-safe-top:${insets.top}px;',
      '--aho-safe-bottom:${insets.bottom}px;',
      '--aho-safe-left:${insets.left}px;',
      '--aho-safe-right:${insets.right}px;',
      '--safe-area-inset-top:${insets.top}px;',
      '--safe-area-inset-bottom:${insets.bottom}px;',
    '}',
    'html{-webkit-text-size-adjust:100%;text-size-adjust:100%;background:#ffffff;}',
    'body{',
      '-webkit-font-smoothing:antialiased;',
      '-moz-osx-font-smoothing:grayscale;',
      'text-rendering:optimizeLegibility;',
      'font-family:Cairo,system-ui,-apple-system,"Segoe UI",sans-serif;',
      'overscroll-behavior-y:none;',
      'padding-top:var(--aho-safe-top);',
      'padding-bottom:var(--aho-safe-bottom);',
      'padding-left:var(--aho-safe-left);',
      'padding-right:var(--aho-safe-right);',
      'box-sizing:border-box;',
    '}',
    '*{-webkit-tap-highlight-color:transparent;}',
    'input,textarea,select{font-size:16px;}'
  ].join('');
  d.head.appendChild(css);

  // 4) First paint signal: the shell keeps the native splash up until the
  //    interface actually has pixels on screen.
  var painted = false;
  function reportPaint() {
    if (painted) return;
    var root = d.getElementById('root') || d.body;
    if (!root || root.childElementCount === 0) return;
    painted = true;
    post({ type: 'ready' });
  }
  var paintTimer = setInterval(function () {
    reportPaint();
    if (painted) clearInterval(paintTimer);
  }, 60);
  setTimeout(function () { clearInterval(paintTimer); post({ type: 'ready' }); }, ${SPLASH_TIMEOUT_MS});
  if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(reportPaint); });

  // 5) Mirror the web history stack to the native shell (back/forward parity).
  function report() {
    post({ type: 'history', length: history.length, url: location.href });
  }
  ['pushState','replaceState'].forEach(function (m) {
    var orig = history[m];
    history[m] = function () { var r = orig.apply(this, arguments); report(); return r; };
  });
  window.addEventListener('popstate', report);
  window.addEventListener('load', function () { report(); reportPaint(); });
  report();
  true;
})();`;
}

function Shell() {
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const injectedJS = useMemo(
    () =>
      buildInjectedJS({
        top: Math.round(insets.top),
        bottom: Math.round(insets.bottom),
        left: Math.round(insets.left),
        right: Math.round(insets.right),
      }),
    [insets.top, insets.bottom, insets.left, insets.right],
  );

  // Warm DNS/TLS to the origin while React Native is still mounting, so the
  // WebView's first request skips the handshake cost.
  useEffect(() => {
    fetch(WEB_URL, { method: "GET", cache: "force-cache" }).catch(() => {});
  }, []);

  const finishSplash = useCallback(() => {
    setReady(true);
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Safety net: never keep the splash longer than the ceiling.
  useEffect(() => {
    const t = setTimeout(finishSplash, SPLASH_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [finishSplash]);

  useEffect(() => {
    if (failed) finishSplash();
  }, [failed, finishSplash]);

  // Android hardware back mirrors the web history stack exactly.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack) {
        webRef.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [canGoBack]);

  const onNavStateChange = useCallback((nav: WebViewNavigation) => {
    setCanGoBack(nav.canGoBack);
  }, []);

  const onMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as { type?: string };
        if (msg.type === "ready") finishSplash();
      } catch {
        /* non-JSON messages are ignored */
      }
    },
    [finishSplash],
  );

  const reload = useCallback(() => {
    setFailed(false);
    webRef.current?.reload();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    webRef.current?.reload();
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  return (
    <View style={styles.root}>
      <StatusBar style="light" translucent backgroundColor="transparent" />
      {failed ? (
        <ScrollView
          contentContainerStyle={[
            styles.errorWrap,
            { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <Image
            source={require("./assets/logo-white.png")}
            style={styles.errorLogo}
            resizeMode="contain"
          />
          <Text style={styles.errorTitle}>تعذّر الاتصال</Text>
          <Text style={styles.errorBody}>
            تأكد من اتصالك بالإنترنت ثم أعد المحاولة.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={reload}>
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <WebView
          ref={webRef}
          source={{ uri: WEB_URL }}
          originWhitelist={["https://*"]}
          style={styles.web}
          // Swipe back/forward gestures use the native WebView history stack,
          // which is the same stack the website's router writes to.
          allowsBackForwardNavigationGestures
          pullToRefreshEnabled
          javaScriptEnabled
          domStorageEnabled
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          // Disk cache keeps warm launches near-instant.
          cacheEnabled
          cacheMode="LOAD_DEFAULT"
          incognito={false}
          androidLayerType="hardware"
          renderToHardwareTextureAndroid
          setSupportMultipleWindows={false}
          mediaPlaybackRequiresUserAction={false}
          allowsInlineMediaPlayback
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          allowsFullscreenVideo
          textZoom={100}
          injectedJavaScriptBeforeContentLoaded={injectedJS}
          onMessage={onMessage}
          onNavigationStateChange={onNavStateChange}
          onError={() => setFailed(true)}
          onHttpError={({ nativeEvent }) => {
            if (nativeEvent.statusCode >= 500) setFailed(true);
          }}
        />
      )}

      {/* Branded bridge between the native splash and the first web paint. */}
      {!ready && !failed && (
        <View style={styles.loader} pointerEvents="none">
          <Image
            source={require("./assets/logo-white.png")}
            style={styles.loaderLogo}
            resizeMode="contain"
          />
          <ActivityIndicator size="small" color={ACCENT} />
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BRAND },
  web: { flex: 1, backgroundColor: "#ffffff" },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BRAND,
    gap: 12,
  },
  loaderLogo: { width: 240, height: 240 },
  errorWrap: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    padding: 24,
    gap: 10,
  },
  errorLogo: { width: 180, height: 180, tintColor: BRAND },
  errorTitle: { fontSize: 20, fontWeight: "700", color: BRAND },
  errorBody: { fontSize: 15, color: "#475569", textAlign: "center" },
  retryBtn: {
    marginTop: 12,
    backgroundColor: ACCENT,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  retryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
