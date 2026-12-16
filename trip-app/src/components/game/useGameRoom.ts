"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type GameId = "tyre" | "werewolf" | "duel";
export type RoomPlayer = { id: string; name: string; avatarUrl: string; connected: boolean; bot?: boolean };
/** A room as the game server sends it to ME (`config` and `view` are already filtered for me). */
export type Room<C = unknown, V = unknown> = {
  code: string;
  game: GameId;
  hostId: string;
  state: "lobby" | "playing" | "ended";
  players: RoomPlayer[];
  config: C;
  view: V | null;
  /** When it arrived here (Date.now()), to turn the server's "ms left" into a countdown. */
  at: number;
};
export type Reply = { ok?: boolean; error?: string; code?: string; game?: GameId; correct?: boolean };

/**
 * The connection to the game server (Socket.IO) and the room I'm in. Rejoins the room after a
 * reconnect; a free Render server sleeps, so "waking" means it may take up to a minute.
 */
export function useGameRoom(serverUrl: string, token: string) {
  const socketRef = useRef<Socket | null>(null);
  const [status, setStatus] = useState<"waking" | "connecting" | "online" | "offline">("connecting");
  const [room, setRoom] = useState<Room | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const slow = setTimeout(() => alive && setStatus((s) => (s === "connecting" ? "waking" : s)), 2500);
    const s = io(serverUrl, { auth: { token }, transports: ["websocket", "polling"], reconnectionDelayMax: 4000 });
    s.on("connect", () => {
      setStatus("online");
      setFatal(null);
    });
    s.on("connect_error", (e) => {
      if (e.message === "unauthorized") setFatal("Phiên chơi đã hết hạn, hãy tải lại trang.");
    });
    s.on("disconnect", () => setStatus("offline"));
    s.on("room", (r: Omit<Room, "at">) => setRoom({ ...r, at: Date.now() }));
    socketRef.current = s;
    return () => {
      alive = false;
      clearTimeout(slow);
      s.disconnect();
    };
  }, [serverUrl, token]);

  // Back in the room after a reconnect.
  const roomCode = room?.code;
  useEffect(() => {
    if (status === "online" && roomCode) socketRef.current?.emit("join", { code: roomCode }, () => {});
  }, [status, roomCode]);

  const emit = useCallback(
    (ev: string, data?: unknown) =>
      new Promise<Reply>((res) => {
        const s = socketRef.current;
        if (!s?.connected) return res({ error: "Đang mất kết nối, thử lại sau giây lát" });
        s.emit(ev, data ?? {}, (r: Reply) => res(r ?? {}));
      }),
    [],
  );

  /** Listen to a game's own event (e.g. "boom"); returns the unsubscribe. */
  const on = useCallback(<T>(ev: string, fn: (data: T) => void) => {
    const s = socketRef.current;
    s?.on(ev, fn);
    return () => void s?.off(ev, fn);
  }, []);

  const leave = useCallback(() => {
    socketRef.current?.emit("leave");
    setRoom(null);
  }, []);

  return { status, room, fatal, emit, on, leave };
}

export type GameRoom = ReturnType<typeof useGameRoom>;

export type GameProps = {
  room: Room;
  me: { id: string; name: string };
  game: GameRoom;
  /** Show an error under the game (cleared on the next action). */
  setError: (e: string | null) => void;
};

/** Ask the server, show its error if any. */
export async function run(p: Pick<GameProps, "game" | "setError">, ev: string, data?: unknown) {
  p.setError(null);
  const r = await p.game.emit(ev, data);
  if (r.error) p.setError(r.error);
  return r;
}

/** A countdown from the server's "ms left" (null = no clock). */
export function leftSeconds(left: number | null | undefined, at: number, now: number) {
  if (left == null) return null;
  return Math.max(0, Math.ceil((left - (now - at)) / 1000));
}

/** Re-render every `ms` while `on` (for countdowns). */
export function useNow(on: boolean, ms = 500) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [on, ms]);
  return now;
}

export const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* not supported */
  }
};
