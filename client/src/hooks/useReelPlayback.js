import { useEffect, useRef, useState } from "react";

const DOUBLE_TAP_MS = 280;

// Autoplay for the visible reel, tap to pause and double tap to like
export function useReelPlayback({ isActive, isMuted, onDoubleTap }) {
  const videoRef = useRef(null);
  const lastTapRef = useRef(0);
  const clickTimeoutRef = useRef(null);
  const isMutedRef = useRef(isMuted);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  // If the browser blocks unmuted autoplay, retry muted
  const play = (video) =>
    video
      .play()
      ?.then(() => setIsPlaying(true))
      .catch((err) => {
        if (err.name === "AbortError") return;
        video.muted = true;
        video
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      });

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playsInline = true;

    if (isActive) {
      video.currentTime = 0;
      video.muted = isMutedRef.current;
      play(video);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [isActive]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video?.duration) setProgress((video.currentTime / video.duration) * 100);
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      play(video);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleVideoClick = (e) => {
    e?.stopPropagation?.();
    const now = Date.now();
    clearTimeout(clickTimeoutRef.current);

    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      lastTapRef.current = 0;
      onDoubleTap();
    } else {
      lastTapRef.current = now;
      clickTimeoutRef.current = setTimeout(togglePlay, DOUBLE_TAP_MS);
    }
  };

  return { videoRef, isPlaying, progress, handleTimeUpdate, handleVideoClick };
}
