"use client";

import { useEffect } from "react";
import { BG_MUSIC_EVENT, BG_MUSIC_SRC, isMusicHeld, isMusicOn, musicVolume } from "@/lib/bg-music";

/**
 * Background music for logged-in people who turned it on (profile page), looping. Browsers only
 * allow sound after a tap, so it starts on the next one. Lives in the bottom nav (root layout):
 * it keeps playing across pages, stops on logout, pauses while the app is in the background and
 * while a page holds it (game rooms).
 * Volume goes through Web Audio, because iPhones ignore `audio.volume`.
 */
export default function BgMusic() {
  useEffect(() => {
    const audio = new Audio(BG_MUSIC_SRC);
    audio.loop = true;
    audio.preload = "none";
    let ctx: AudioContext | null = null;
    let gain: GainNode | null = null;
    let disposed = false;

    const applyVolume = () => {
      const v = musicVolume();
      if (gain) gain.gain.value = v;
      else audio.volume = v;
    };
    // Built on the first play (inside a tap), once per player.
    const ensureGraph = () => {
      if (ctx || typeof AudioContext === "undefined") return;
      try {
        ctx = new AudioContext();
        gain = ctx.createGain();
        ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
        audio.volume = 1;
      } catch {
        ctx = null;
        gain = null;
      }
    };

    const gestures = ["pointerdown", "keydown", "touchstart"] as const;
    const stopWaiting = () => gestures.forEach((g) => window.removeEventListener(g, onGesture));
    function onGesture() {
      stopWaiting();
      start();
    }
    function start() {
      if (disposed || !isMusicOn() || isMusicHeld() || document.hidden) return;
      ensureGraph();
      applyVolume();
      ctx?.resume().catch(() => {});
      audio.play().catch(() => {
        // not allowed yet: try again on the next tap (unless gone meanwhile, e.g. logged out)
        if (disposed) return;
        gestures.forEach((g) => window.addEventListener(g, onGesture, { once: true, passive: true }));
      });
    }
    const sync = () => {
      applyVolume();
      if (!isMusicOn() || isMusicHeld()) audio.pause();
      else if (audio.paused) start();
    };
    const onVisibility = () => (document.hidden ? audio.pause() : sync());

    start();
    window.addEventListener(BG_MUSIC_EVENT, sync);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      stopWaiting();
      window.removeEventListener(BG_MUSIC_EVENT, sync);
      document.removeEventListener("visibilitychange", onVisibility);
      audio.pause();
      audio.src = "";
      ctx?.close().catch(() => {});
    };
  }, []);
  return null;
}
