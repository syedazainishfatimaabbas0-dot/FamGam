import { io, Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';
import type { PlayerId } from '../types';

const SERVER_URL_KEY = 'famgam_server_url';
const SESSION_KEY = 'famgam_last_room';
const DEFAULT_ANDROID_SERVER = 'http://172.16.26.206:4000';

export function getServerBaseUrl(): string {
  const saved = localStorage.getItem(SERVER_URL_KEY);
  if (saved && saved.trim()) return saved.trim().replace(/\/$/, '');
  // Inside native Android APK (Capacitor), point to Baba's Wi-Fi / Cloud server
  if (Capacitor.isNativePlatform()) {
    return DEFAULT_ANDROID_SERVER;
  }
  // In Vite dev or same-origin web deployment, relative URLs work automatically
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    return '';
  }
  return DEFAULT_ANDROID_SERVER;
}

export function setServerBaseUrl(url: string) {
  localStorage.setItem(SERVER_URL_KEY, url.trim().replace(/\/$/, ''));
}

export function saveRoomSession(code: string, playerId: PlayerId, playerName: string) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ code, playerId, playerName, savedAt: Date.now() }));
  } catch {
    // ignore
  }
}

export function loadRoomSession(): { code: string; playerId: PlayerId; playerName: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Valid for 6 hours for seamless disconnect recovery
    if (Date.now() - (parsed.savedAt || 0) > 6 * 60 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearRoomSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    const base = getServerBaseUrl();
    socketInstance = io(base || undefined, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      transports: ['websocket', 'polling']
    });
  }
  return socketInstance;
}

export function resetSocketConnection() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  return getSocket();
}
