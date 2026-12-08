import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Volume2, VolumeX, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* Media shared by every case study layout: the walkthrough player and click-to-zoom screenshots. */

const SPEEDS = [0.5, 1, 1.5, 2];

export function ZoomableScreenshot({
  src,
  alt,
  ringClassName = "focus-visible:ring-[#3B6FD4]",
  className,
  imageClassName,
  hint = true,
}: {
  src: string;
  alt: string;
  ringClassName?: string;
  className?: string;
  /** Crops the inline preview (e.g. a fixed aspect); the enlarged view always shows the whole image. */
  imageClassName?: string;
  /** The "Tap to zoom" badge on phones; off for thumbnails too small to carry it. */
  hint?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge ${alt}`}
        className={cn("relative block w-full rounded-xl overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2", ringClassName, className)}
      >
        <img src={src} alt={alt} loading="lazy" decoding="async" className={cn("w-full object-cover", imageClassName)} />
{hint && (
                  <span className="sm:hidden absolute bottom-2 right-2 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur-sm">
          <Maximize2 className="h-3 w-3" />
          Tap to zoom
        </span>
        )}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="lightbox"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] overflow-auto overscroll-contain bg-black/92"
              onClick={() => setOpen(false)}
            >
              <div className="flex min-h-full min-w-max items-center p-4 sm:min-w-0 sm:justify-center sm:p-10">
                <img
                  src={src}
                  alt={alt}
                  onClick={(e) => e.stopPropagation()}
                  className="w-[1100px] max-w-none rounded-lg sm:w-auto sm:max-w-full sm:max-h-[88vh]"
                />
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close enlarged screenshot"
                className="fixed right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}
              >
                <X className="h-5 w-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

/** `accent` colours the progress bar; `neutral` swaps the blue control chips for the site's neutral ones. */
export function CaseStudyVideo({
  src,
  poster,
  isDark,
  accent = "#3B6FD4",
  neutral = false,
  className,
}: {
  src: string;
  poster?: string;
  isDark: boolean;
  accent?: string;
  neutral?: boolean;
  className?: string;
}) {
  const chip = neutral
    ? isDark ? "bg-white/10 group-hover/ctl:bg-white/20 text-white/75 group-hover/ctl:text-white" : "bg-slate-900/[0.06] group-hover/ctl:bg-slate-900/[0.12] text-slate-700 group-hover/ctl:text-slate-950"
    : isDark ? "bg-white/10 group-hover/ctl:bg-white/20 text-white/70 group-hover/ctl:text-white" : "bg-blue-50 group-hover/ctl:bg-blue-100 text-blue-600";
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
      setHasStarted(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  }

  function handleFullscreen() {
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!v) return;
    if (v.requestFullscreen) v.requestFullscreen();
    else v.webkitEnterFullscreen?.();
  }

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  }

  function handleLoadedMetadata() {
    setDuration(videoRef.current?.duration ?? 0);
  }

  function handleScrub(e: React.MouseEvent<HTMLDivElement>) {
    const v = videoRef.current;
    if (!v) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    v.currentTime = pct * v.duration;
  }

  function cycleSpeed() {
    const v = videoRef.current;
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (v) v.playbackRate = next;
  }

  function formatTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  const currentTime = duration ? (progress / 100) * duration : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      className={cn(
        "w-full rounded-2xl overflow-hidden border group",
        isDark ? "border-white/10 bg-black/40" : neutral ? "border-slate-900/10 bg-white/60" : "border-blue-100/80 bg-black/5",
        className,
      )}
    >
      {/* ── Video + overlay ── */}
      <div className="relative w-full aspect-video bg-black cursor-pointer" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          preload="metadata"
          muted
          playsInline
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => { setIsPlaying(false); setHasStarted(false); setProgress(0); }}
          className="w-full h-full object-cover"
        />

        {/* Big play button overlay — shown before first play */}
        <AnimatePresence>
          {!hasStarted && (
            <motion.div
              key="play-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/30 backdrop-blur-[2px]"
            >
              <motion.div
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                className="w-16 h-16 rounded-full flex items-center justify-center shadow-2xl"
                style={{ background: neutral ? "#ffffff" : "rgba(59,111,212,0.92)" }}
              >
                <Play className={cn("w-6 h-6 translate-x-0.5", neutral ? "text-[#1a1a2e] fill-[#1a1a2e]" : "text-white fill-white")} />
              </motion.div>
              <div className="text-center">
                <p className="text-white/90 text-sm font-medium tracking-wide">Platform Walkthrough</p>
                <p className="text-white/45 text-[11px] font-mono mt-0.5">
                  {duration ? formatTime(duration) : "Loading…"}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pause indicator on click when playing */}
        <AnimatePresence>
          {hasStarted && !isPlaying && (
            <motion.div
              key="pause-overlay"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
                <Play className="w-5 h-5 text-white fill-white translate-x-0.5" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Controls bar ── */}
      <div className={cn(
        "flex items-center gap-4 px-4 py-2.5 border-t",
        isDark ? "border-white/8 bg-white/[0.03]" : neutral ? "border-slate-900/8 bg-white/70" : "border-blue-100/60 bg-white/50",
      )}>
        {/* Play/pause */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="group/ctl -m-2 flex h-11 w-11 shrink-0 items-center justify-center"
        >
          <span className={cn(
            "flex items-center justify-center w-7 h-7 rounded-full transition-all duration-150",
            chip,
          )}>
            {isPlaying
              ? <span className="flex gap-[3px]"><span className="w-[3px] h-3 rounded-sm bg-current"/><span className="w-[3px] h-3 rounded-sm bg-current"/></span>
              : <Play className="w-3 h-3 fill-current translate-x-px" />}
          </span>
        </button>

        {/* Time */}
        <span className={cn("font-mono text-[10px] shrink-0 tabular-nums", isDark ? "text-white/55" : "text-slate-500")}>
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        {/* Scrubber */}
        <div
          className="flex-1 -my-3 py-3 cursor-pointer"
          onClick={handleScrub}
        >
          <div className={cn("h-1 rounded-full relative overflow-hidden", isDark ? "bg-white/10" : "bg-slate-200")}>
            <div
              className="absolute left-0 top-0 h-full rounded-full transition-none"
              style={{ width: `${progress}%`, backgroundColor: accent }}
            />
          </div>
        </div>

        {/* Mute */}
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          className="group/ctl -m-2 flex h-11 w-11 shrink-0 items-center justify-center"
        >
          <span className={cn(
            "flex items-center justify-center w-7 h-7 rounded-full transition-all duration-150",
            chip,
          )}>
            {isMuted
              ? <VolumeX className="w-3.5 h-3.5" />
              : <Volume2 className="w-3.5 h-3.5" />}
          </span>
        </button>

        {/* Playback speed */}
        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${speed}×`}
          className="group/ctl -m-2 flex h-11 min-w-11 shrink-0 items-center justify-center px-2"
        >
          <span className={cn(
            "flex items-center justify-center h-7 px-2 rounded-full font-mono text-[10px] font-medium transition-all duration-150",
            chip,
          )}>
            {speed === 1 ? "1×" : `${speed}×`}
          </span>
        </button>

        {/* Fullscreen */}
        <button
          type="button"
          onClick={handleFullscreen}
          aria-label="Fullscreen"
          className="group/ctl -m-2 flex h-11 w-11 shrink-0 items-center justify-center"
        >
          <span className={cn(
            "flex items-center justify-center w-7 h-7 rounded-full transition-all duration-150",
            chip,
          )}>
            <Maximize2 className="w-3 h-3" />
          </span>
        </button>
      </div>
    </motion.div>
  );
}
