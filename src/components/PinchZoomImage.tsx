import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  alt?: string;
  className?: string;
  minScale?: number;
  maxScale?: number;
  /** notified when zoom level changes (1 = not zoomed) */
  onScaleChange?: (scale: number) => void;
};

type Point = { x: number; y: number };

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Pinch-to-zoom / pan image viewer.
 * - Two-finger pinch zooms around the gesture midpoint
 * - One finger pans only while zoomed (so page scroll stays smooth at 1x)
 * - Double tap toggles 2.5x zoom, wheel + ctrl/trackpad zooms on desktop
 */
export function PinchZoomImage({
  src,
  alt = "",
  className = "",
  minScale = 1,
  maxScale = 4,
  onScaleChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [animating, setAnimating] = useState(false);

  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ dist: number; scale: number; mid: Point; offset: Point } | null>(null);
  const pan = useRef<{ start: Point; offset: Point } | null>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  useEffect(() => {
    onScaleChange?.(scale);
  }, [scale, onScaleChange]);

  const bound = useCallback((next: Point, s: number): Point => {
    const el = containerRef.current;
    if (!el) return next;
    const { width, height } = el.getBoundingClientRect();
    const maxX = Math.max(0, (width * s - width) / 2);
    const maxY = Math.max(0, (height * s - height) / 2);
    return { x: clamp(next.x, -maxX, maxX), y: clamp(next.y, -maxY, maxY) };
  }, []);

  const zoomAt = useCallback(
    (nextScale: number, focal: Point, baseScale: number, baseOffset: Point) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const s = clamp(nextScale, minScale, maxScale);
      const ratio = s / baseScale;
      const next = {
        x: focal.x - cx - (focal.x - cx - baseOffset.x) * ratio,
        y: focal.y - cy - (focal.y - cy - baseOffset.y) * ratio,
      };
      setScale(s);
      setOffset(s <= 1.001 ? { x: 0, y: 0 } : bound(next, s));
    },
    [bound, maxScale, minScale],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    const el = containerRef.current;
    if (!el) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture?.(e.pointerId);
    setAnimating(false);

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { dist: dist(a, b), scale, mid: mid(a, b), offset };
      pan.current = null;
    } else if (pointers.current.size === 1) {
      if (scale > 1) pan.current = { start: { x: e.clientX, y: e.clientY }, offset };
      // double tap
      const now = Date.now();
      if (now - lastTap.current < 300) {
        setAnimating(true);
        if (scale > 1.05) {
          setScale(1);
          setOffset({ x: 0, y: 0 });
        } else {
          zoomAt(2.5, { x: e.clientX, y: e.clientY }, 1, { x: 0, y: 0 });
        }
        lastTap.current = 0;
      } else {
        lastTap.current = now;
      }
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && gesture.current) {
      e.preventDefault();
      const [a, b] = [...pointers.current.values()];
      const d = dist(a, b);
      if (gesture.current.dist > 0) {
        const g = gesture.current;
        zoomAt((d / g.dist) * g.scale, mid(a, b), g.scale, g.offset);
      }
      return;
    }

    if (pan.current && scale > 1) {
      e.preventDefault();
      const p = pan.current;
      setOffset(
        bound(
          { x: p.offset.x + (e.clientX - p.start.x), y: p.offset.y + (e.clientY - p.start.y) },
          scale,
        ),
      );
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) gesture.current = null;
    if (pointers.current.size === 0) {
      pan.current = null;
      if (scale <= 1.02) {
        setAnimating(true);
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoomAt(scale * (e.deltaY < 0 ? 1.12 : 0.89), { x: e.clientX, y: e.clientY }, scale, offset);
  };

  const zoomedIn = scale > 1.02;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        touchAction: zoomedIn ? "none" : "pan-y pinch-zoom",
        cursor: zoomedIn ? "grab" : "zoom-in",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={endPointer}
      onWheel={onWheel}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="h-full w-full object-contain will-change-transform"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          transition: animating ? "transform 220ms cubic-bezier(0.22,1,0.36,1)" : "none",
        }}
        onTransitionEnd={() => setAnimating(false)}
      />
    </div>
  );
}
