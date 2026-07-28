import { useEffect, useRef, useState } from "react";
import splashVideo from "@/assets/aho-splash.mp4.asset.json";
import splashPoster from "@/assets/aho-splash-poster.jpg.asset.json";

const MAX_MS = 8000;

/**
 * Full-screen intro video shown once at app start (per browser session).
 * Fits the screen on every device (contain, never cropped/oversized).
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [hiding, setHiding] = useState(false);
  const doneRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setHiding(true);
    setTimeout(onDone, 400);
  };

  useEffect(() => {
    const t = setTimeout(finish, MAX_MS);
    let stallTimer: ReturnType<typeof setTimeout> | undefined;

    // iOS/Android: autoplay only allowed when muted + playsinline.
    const v = videoRef.current;
    if (!v) return () => clearTimeout(t);

    v.muted = true;
    v.defaultMuted = true;

    const tryPlay = () => {
      const p = v.play();
      // If autoplay is blocked, the poster stays visible and the max timeout ends the splash.
      if (p && typeof p.catch === "function") p.catch(() => {});
    };

    // Guard against buffering hiccups on slow mobile networks.
    const onStall = () => {
      clearTimeout(stallTimer);
      stallTimer = setTimeout(finish, 3000);
    };
    const onPlaying = () => clearTimeout(stallTimer);

    if (v.readyState >= 2) tryPlay();
    else v.addEventListener("loadeddata", tryPlay, { once: true });

    v.addEventListener("stalled", onStall);
    v.addEventListener("waiting", onStall);
    v.addEventListener("playing", onPlaying);

    return () => {
      clearTimeout(t);
      clearTimeout(stallTimer);
      v.removeEventListener("stalled", onStall);
      v.removeEventListener("waiting", onStall);
      v.removeEventListener("playing", onPlaying);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <div
      onClick={finish}
      className={`fixed inset-0 z-[100] bg-[var(--brand)] flex items-center justify-center overflow-hidden transition-opacity duration-400 ${
        hiding ? "opacity-0" : "opacity-100"
      }`}
      style={{ height: "100dvh", width: "100vw" }}
    >
      <video
        ref={videoRef}
        src={splashVideo.url}
        poster={splashPoster.url}
        autoPlay
        muted
        playsInline
        {...({ "webkit-playsinline": "true" } as Record<string, string>)}

        disablePictureInPicture
        controls={false}
        preload="auto"
        onEnded={finish}
        onError={finish}
        onStalled={() => {}}
        className="max-w-full max-h-full w-auto h-auto object-contain"
      />
      <button
        onClick={finish}
        className="absolute bottom-[max(2rem,env(safe-area-inset-bottom))] inset-x-0 mx-auto w-fit text-xs font-bold text-white/90 px-4 py-2 rounded-full bg-black/30 backdrop-blur"
      >
        تخطي
      </button>
    </div>
  );
}
