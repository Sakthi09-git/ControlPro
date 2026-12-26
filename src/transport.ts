import { useSyncExternalStore } from 'react';

export type KeyCode =
  | 'DPAD_UP'
  | 'DPAD_DOWN'
  | 'DPAD_LEFT'
  | 'DPAD_RIGHT'
  | 'OK'
  | 'BACK'
  | 'HOME'
  | 'VOL_UP'
  | 'VOL_DOWN'
  | 'MUTE'
  | 'BACKSPACE';

export type Packet =
  | { type: 'KEY'; code: KeyCode }
  | { type: 'TEXT'; value: string }
  | { type: 'MOUSE_MOVE'; dx: number; dy: number }
  | { type: 'MOUSE_CLICK' }
  | { type: 'MOUSE_SCROLL'; delta: number };

export type ConnectionState = 'connected' | 'connecting' | 'disconnected';

export interface PacketLogEntry {
  id: number;
  timestamp: number;
  packet: Packet;
  json: string;
  delivered: boolean;
}

const STORAGE_KEY_URL = 'jiocontrol_ws_url';
export const DEFAULT_WS_URL = 'ws://192.168.29.45:81';
const MAX_RING_BUFFER = 20;
const MOUSE_THROTTLE_MS = 16; // 60Hz max

class WebSocketTransport {
  private ws: WebSocket | null = null;
  private url: string;
  private state: ConnectionState = 'disconnected';
  private manualDisconnect = false;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private packetRing: PacketLogEntry[] = [];
  private nextPacketId = 1;
  private listeners = new Set<() => void>();

  // Mouse move throttling state (60Hz / 16ms)
  private lastMouseSentAt = 0;
  private pendingDx = 0;
  private pendingDy = 0;
  private mouseFlushTimer: number | null = null;

  // Snapshot cache for useSyncExternalStore
  private snapshot: {
    url: string;
    state: ConnectionState;
    packets: PacketLogEntry[];
  };

  constructor() {
    let savedUrl = DEFAULT_WS_URL;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_URL);
      if (stored && stored.trim()) {
        savedUrl = stored.trim();
      }
    } catch {
      // Ignore storage errors
    }
    this.url = savedUrl;
    this.snapshot = {
      url: this.url,
      state: this.state,
      packets: this.packetRing,
    };
  }

  private emit() {
    this.snapshot = {
      url: this.url,
      state: this.state,
      packets: [...this.packetRing],
    };
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  setUrl(newUrl: string) {
    const trimmed = newUrl.trim() || DEFAULT_WS_URL;
    this.url = trimmed;
    try {
      localStorage.setItem(STORAGE_KEY_URL, trimmed);
    } catch {
      // Ignore storage errors
    }
    this.emit();
  }

  connect(targetUrl?: string) {
    if (targetUrl !== undefined) {
      this.setUrl(targetUrl);
    }
    this.manualDisconnect = false;
    this.clearReconnectTimer();
    this.closeSocketOnly();

    this.state = 'connecting';
    this.emit();

    try {
      const socket = new WebSocket(this.url);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.reconnectAttempts = 0;
        this.state = 'connected';
        this.emit();
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.ws = null;
        this.state = 'disconnected';
        this.emit();
        if (!this.manualDisconnect) {
          this.scheduleReconnect();
        }
      };

      socket.onerror = () => {
        // onclose will handle state transition and reconnect
      };
    } catch {
      this.ws = null;
      this.state = 'disconnected';
      this.emit();
      if (!this.manualDisconnect) {
        this.scheduleReconnect();
      }
    }
  }

  disconnect() {
    this.manualDisconnect = true;
    this.clearReconnectTimer();
    this.clearMouseFlushTimer();
    this.pendingDx = 0;
    this.pendingDy = 0;
    this.closeSocketOnly();
    this.state = 'disconnected';
    this.emit();
  }

  private closeSocketOnly() {
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.onopen = null;
      old.onclose = null;
      old.onerror = null;
      try {
        old.close();
      } catch {
        // Ignore close errors
      }
    }
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearMouseFlushTimer() {
    if (this.mouseFlushTimer !== null) {
      window.clearTimeout(this.mouseFlushTimer);
      this.mouseFlushTimer = null;
    }
  }

  private scheduleReconnect() {
    this.clearReconnectTimer();
    const delay = Math.min(1000 * Math.pow(1.6, this.reconnectAttempts), 8000);
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.manualDisconnect) {
        this.connect();
      }
    }, delay);
  }

  private pushToRingBuffer(packet: Packet, json: string, delivered: boolean) {
    const entry: PacketLogEntry = {
      id: this.nextPacketId++,
      timestamp: Date.now(),
      packet,
      json,
      delivered,
    };
    this.packetRing = [entry, ...this.packetRing].slice(0, MAX_RING_BUFFER);
    this.emit();
  }

  sendPacket(packet: Packet): boolean {
    const json = JSON.stringify(packet);
    let delivered = false;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(json);
        delivered = true;
      } catch {
        delivered = false;
      }
    }
    this.pushToRingBuffer(packet, json, delivered);
    return delivered;
  }

  sendKey(code: KeyCode) {
    return this.sendPacket({ type: 'KEY', code });
  }

  sendText(value: string) {
    if (!value) return false;
    return this.sendPacket({ type: 'TEXT', value });
  }

  sendMouseClick() {
    return this.sendPacket({ type: 'MOUSE_CLICK' });
  }

  sendMouseScroll(delta: number) {
    const intDelta = Math.round(delta);
    if (intDelta === 0) return false;
    return this.sendPacket({ type: 'MOUSE_SCROLL', delta: intDelta });
  }

  sendMouseMove(dx: number, dy: number) {
    this.pendingDx += dx;
    this.pendingDy += dy;

    const now = performance.now();
    const elapsed = now - this.lastMouseSentAt;

    if (elapsed >= MOUSE_THROTTLE_MS) {
      this.flushMouseMove();
    } else if (this.mouseFlushTimer === null) {
      const wait = Math.max(1, MOUSE_THROTTLE_MS - elapsed);
      this.mouseFlushTimer = window.setTimeout(() => {
        this.mouseFlushTimer = null;
        this.flushMouseMove();
      }, wait);
    }
  }

  private flushMouseMove() {
    const dx = Math.round(this.pendingDx);
    const dy = Math.round(this.pendingDy);
    this.pendingDx -= dx;
    this.pendingDy -= dy;

    if (dx === 0 && dy === 0) return;
    this.lastMouseSentAt = performance.now();
    this.sendPacket({ type: 'MOUSE_MOVE', dx, dy });
  }

  clearLog() {
    this.packetRing = [];
    this.emit();
  }
}

export const transport = new WebSocketTransport();

export function useTransport() {
  const snap = useSyncExternalStore(transport.subscribe, transport.getSnapshot);
  return {
    url: snap.url,
    state: snap.state,
    packets: snap.packets,
    connect: (u?: string) => transport.connect(u),
    disconnect: () => transport.disconnect(),
    setUrl: (u: string) => transport.setUrl(u),
    sendKey: (code: KeyCode) => transport.sendKey(code),
    sendText: (value: string) => transport.sendText(value),
    sendMouseMove: (dx: number, dy: number) => transport.sendMouseMove(dx, dy),
    sendMouseClick: () => transport.sendMouseClick(),
    sendMouseScroll: (delta: number) => transport.sendMouseScroll(delta),
    clearLog: () => transport.clearLog(),
  };
}
