/**
 * useAudioPlayer.js
 * Manages audio playback state for voice notes.
 */

import { useState, useRef, useCallback, useEffect } from 'react';

export function useAudioPlayer(src, mimeType) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [canPlay, setCanPlay] = useState(null); // null = unknown, true/false = known
  const [error, setError] = useState(null);

  // Create audio element
  useEffect(() => {
    if (!src) return;

    const audio = new Audio();
    audioRef.current = audio;

    audio.preload = 'metadata';
    audio.playbackRate = speed;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onDuration = () => setDuration(audio.duration || 0);
    const onEnded = () => { setIsPlaying(false); setCurrentTime(0); };
    const onCanPlay = () => setCanPlay(true);
    const onError = () => {
      setCanPlay(false);
      setError('This audio format cannot be played by this browser.');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onDuration);
    audio.addEventListener('durationchange', onDuration);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onError);

    audio.src = src;

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onDuration);
      audio.removeEventListener('durationchange', onDuration);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onError);
      audio.src = '';
      audioRef.current = null;
    };
  }, [src]);

  // Sync speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const play = useCallback(async () => {
    if (!audioRef.current) return;
    try {
      await audioRef.current.play();
      setIsPlaying(true);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const pause = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    setIsPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    if (isPlaying) pause(); else play();
  }, [isPlaying, play, pause]);

  const seek = useCallback((time) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const cycleSpeed = useCallback(() => {
    const speeds = [1, 1.5, 2];
    setSpeed(s => {
      const idx = speeds.indexOf(s);
      return speeds[(idx + 1) % speeds.length];
    });
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    speed,
    canPlay,
    error,
    toggle,
    seek,
    cycleSpeed,
  };
}
