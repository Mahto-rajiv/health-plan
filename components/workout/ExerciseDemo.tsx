'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';

const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Looping 60fps demo video of a library exercise; it plays only while on screen, and paused it holds the still first frame. */
export function ExerciseDemo({ id, label }: { id: string; label: string }) {
  const reduce = useSyncExternalStore(subscribeMotion, reducedMotion, () => false);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const paused = userPaused ?? reduce;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (paused || !visible) el.pause();
    else el.play().catch(() => {});
  }, [paused, visible]);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white ring-1 ring-line/70">
      <video
        ref={ref}
        src={`/exercises/${id}.mp4`}
        poster={`/exercises/${id}.webp`}
        aria-label={`Demonstration: ${label}`}
        width={360}
        height={360}
        muted
        loop
        playsInline
        preload="metadata"
        disablePictureInPicture
        className="mx-auto block aspect-square w-full max-w-[22rem] object-contain"
      />
      <button
        type="button"
        onClick={() => setUserPaused(!paused)}
        aria-label={paused ? `Play ${label} demo` : `Pause ${label} demo`}
        className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur hover:bg-black/85"
      >
        {paused ? <Play size={14} fill="currentColor" aria-hidden /> : <Pause size={14} fill="currentColor" aria-hidden />}
      </button>
    </div>
  );
}
