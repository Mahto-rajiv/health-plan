'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Looping 60fps demo video of a library exercise. The still poster sits underneath in a fixed square box
 * (no layout shift) and the video fades in over it once its first frame is decoded. It plays only while
 * on screen; with reduced motion it stays on the poster until the user presses play.
 */
export function ExerciseDemo({ id, label }: { id: string; label: string }) {
  const reduce = useSyncExternalStore(subscribeMotion, reducedMotion, () => false);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const paused = userPaused ?? reduce;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: '150px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.readyState >= 2) setReady(true);
    if (paused || !visible) el.pause();
    else el.play().catch(() => {});
  }, [paused, visible]);

  return (
    <div
      ref={boxRef}
      className="relative mx-auto aspect-square w-full max-w-[22rem] overflow-hidden rounded-2xl bg-white ring-1 ring-line/70"
      style={{ backgroundImage: `url(/exercises/${id}.webp)`, backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }}
    >
      <video
        ref={ref}
        src={`/exercises/${id}.mp4`}
        aria-label={`Demonstration: ${label}`}
        width={360}
        height={360}
        muted
        loop
        playsInline
        preload={near ? 'auto' : 'none'}
        disablePictureInPicture
        onLoadedData={() => setReady(true)}
        onPlaying={() => setReady(true)}
        className={cn('absolute inset-0 block size-full bg-white object-contain transition-opacity duration-300 [transition-timing-function:var(--ease-out)]', ready ? 'opacity-100' : 'opacity-0')}
      />
      <button
        type="button"
        onClick={() => setUserPaused(!paused)}
        aria-label={paused ? `Play ${label} demo` : `Pause ${label} demo`}
        className="press absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/70 text-white opacity-80 transition-opacity hover:bg-black/85 hover:opacity-100 focus-visible:opacity-100"
      >
        {paused ? <Play size={14} fill="currentColor" aria-hidden /> : <Pause size={14} fill="currentColor" aria-hidden />}
      </button>
    </div>
  );
}
