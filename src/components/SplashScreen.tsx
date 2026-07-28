import { useEffect, useRef, useState } from "react";
import splashVideo from "@/assets/aho-splash.mp4.asset.json";

const MAX_MS = 5000;

/**
 * Full-screen intro video shown once at app start (per browser session).
 */
export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [hiding, setHiding] = useState(false);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setHiding(true);
    setTimeout(onDone, 400);
  };

  useEffect(() => {
    const t = setTimeout(finish, MAX_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      onClick={finish}
      className={`fixed inset-0 z-[100] bg-[var(--brand)] flex items-center justify-center transition-opacity duration-400 ${
        hiding ? "opacity-0" : "opacity-100"
      }`}
    >
      <video
        src={splashVideo.url}
        autoPlay
        muted
        playsInline
        onEnded={finish}
        onError={finish}
        className="w-full h-full object-cover"
      />
      <button
        onClick={finish}
        className="absolute bottom-8 inset-x-0 mx-auto w-fit text-xs font-bold text-white/80 px-4 py-2 rounded-full bg-black/25 backdrop-blur"
      >
        تخطي
      </button>
    </div>
  );
}
