"use client";

/** Background music settings, kept on this device (set on the profile page). Off by default. */
const ON_KEY = "bg-music-on";
const VOLUME_KEY = "bg-music-volume";
export const BG_MUSIC_EVENT = "bg-music-change";
export const BG_MUSIC_SRC = "/audio/bg-music.m4a";
export const DEFAULT_VOLUME = 0.05;

export const isMusicOn = () => localStorage.getItem(ON_KEY) === "1";

// Paused for a while by the page (e.g. while in a game room), whatever the setting says.
let held = false;
export const isMusicHeld = () => held;
export function holdMusic(on: boolean) {
  if (held === on) return;
  held = on;
  window.dispatchEvent(new Event(BG_MUSIC_EVENT));
}

/** 0–1. */
export function musicVolume() {
  const v = Number(localStorage.getItem(VOLUME_KEY));
  return localStorage.getItem(VOLUME_KEY) !== null && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_VOLUME;
}

const changed = () => window.dispatchEvent(new Event(BG_MUSIC_EVENT));

export function setMusicOn(on: boolean) {
  if (on) localStorage.setItem(ON_KEY, "1");
  else localStorage.removeItem(ON_KEY);
  changed();
}

export function setMusicVolume(v: number) {
  localStorage.setItem(VOLUME_KEY, String(Math.min(1, Math.max(0, v))));
  changed();
}
