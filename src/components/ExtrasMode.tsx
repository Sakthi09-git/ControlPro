import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Vibrate,
  Clock,
  Zap,
  Trash2,
  Terminal,
} from 'lucide-react';
import type { ConnectionState, KeyCode, PacketLogEntry } from '../transport';
import { useFeedbackSettings } from '../feedback';

interface ExtrasModeProps {
  wsUrl: string;
  wsState: ConnectionState;
  packets: PacketLogEntry[];
  sleepSecondsLeft: number | null;
  onConnect: (url: string) => void;
  onDisconnect: () => void;
  onClearLog: () => void;
  onSetSleepMinutes: (minutes: number | null) => void;
  onSendKey: (code: KeyCode) => void;
}

function formatCountdown(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExtrasMode: React.FC<ExtrasModeProps> = ({
  wsUrl,
  wsState,
  packets,
  sleepSecondsLeft,
  onConnect,
  onDisconnect,
  onClearLog,
  onSetSleepMinutes,
  onSendKey,
}) => {
  const [urlInput, setUrlInput] = useState(wsUrl);
  const { soundEnabled, hapticsEnabled, setSoundEnabled, setHapticsEnabled, trigger } =
    useFeedbackSettings();

  const isConnected = wsState === 'connected';
  const isConnecting = wsState === 'connecting';

  const handleToggleConnection = (e: React.FormEvent) => {
    e.preventDefault();
    trigger();
    if (isConnected || isConnecting) {
      onDisconnect();
    } else {
      onConnect(urlInput);
    }
  };

  const runMacro = (steps: KeyCode[]) => {
    trigger();
    steps.forEach((code, idx) => {
      window.setTimeout(() => {
        onSendKey(code);
      }, idx * 140);
    });
  };

  return (
    <div className="thin-scrollbar flex h-full w-full flex-col gap-3 overflow-y-auto px-4 py-3">
      {/* WebSocket Connection Setup */}
      <form
        onSubmit={handleToggleConnection}
        className="rounded-2xl border border-[#262626] bg-[#141414] p-3.5"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
            ESP32 WebSocket Endpoint
          </span>
          <span
            className={`text-[11px] font-semibold uppercase ${
              isConnected
                ? 'text-emerald-400'
                : isConnecting
                  ? 'text-amber-400'
                  : 'text-red-400'
            }`}
          >
            {wsState}
          </span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="ws://192.168.29.45:81"
            className="min-w-0 flex-1 rounded-xl border border-[#262626] bg-[#0a0a0a] px-3 py-2 font-mono text-xs text-white placeholder-neutral-600 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 ${
              isConnected || isConnecting
                ? 'border border-red-500/40 bg-red-500/15 text-red-400'
                : 'bg-blue-600 text-white'
            }`}
          >
            {isConnected || isConnecting ? (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                <span>Disconnect</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5" />
                <span>Connect</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Sound & Haptics Toggles */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) trigger();
          }}
          className={`flex items-center justify-between rounded-2xl border p-3 text-left transition-all active:scale-95 ${
            soundEnabled
              ? 'border-blue-500/40 bg-blue-500/10 text-white'
              : 'border-[#262626] bg-[#141414] text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-blue-400" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span className="text-xs font-medium">Click Sound</span>
          </div>
          <span className="text-[10px] font-bold uppercase">
            {soundEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            const next = !hapticsEnabled;
            setHapticsEnabled(next);
            if (next && typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(25);
            }
          }}
          className={`flex items-center justify-between rounded-2xl border p-3 text-left transition-all active:scale-95 ${
            hapticsEnabled
              ? 'border-blue-500/40 bg-blue-500/10 text-white'
              : 'border-[#262626] bg-[#141414] text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Vibrate className={`h-4 w-4 ${hapticsEnabled ? 'text-blue-400' : ''}`} />
            <span className="text-xs font-medium">Haptics</span>
          </div>
          <span className="text-[10px] font-bold uppercase">
            {hapticsEnabled ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Sleep Timer */}
      <div className="rounded-2xl border border-[#262626] bg-[#141414] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
            <Clock className="h-3.5 w-3.5 text-blue-400" />
            <span>Sleep Timer</span>
          </div>
          {sleepSecondsLeft !== null && (
            <span className="font-mono text-xs font-semibold text-blue-400">
              {formatCountdown(sleepSecondsLeft)}
            </span>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[15, 30, 60].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => {
                trigger();
                onSetSleepMinutes(mins);
              }}
              className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-200 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15"
            >
              {mins}m
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              trigger();
              onSetSleepMinutes(null);
            }}
            className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-400 transition-all active:scale-95 active:border-red-500/40 active:text-red-400"
          >
            Off
          </button>
        </div>
      </div>

      {/* Quick Macros */}
      <div className="rounded-2xl border border-[#262626] bg-[#141414] p-3.5">
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
          <Zap className="h-3.5 w-3.5 text-blue-400" />
          <span>Quick Macros</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => runMacro(['HOME', 'OK'])}
            className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-200 active:scale-95 active:border-blue-500"
          >
            Home + OK
          </button>
          <button
            type="button"
            onClick={() => runMacro(['VOL_UP', 'VOL_UP', 'VOL_UP'])}
            className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-200 active:scale-95 active:border-blue-500"
          >
            Vol Up x3
          </button>
          <button
            type="button"
            onClick={() => runMacro(['BACK', 'BACK'])}
            className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-200 active:scale-95 active:border-blue-500"
          >
            Back x2
          </button>
          <button
            type="button"
            onClick={() => runMacro(['MUTE'])}
            className="rounded-xl border border-[#262626] bg-[#0a0a0a] py-2 text-xs font-medium text-neutral-200 active:scale-95 active:border-blue-500"
          >
            Instant Mute
          </button>
        </div>
      </div>

      {/* Live JSON Packet Monitor (Ring Buffer of last 20) */}
      <div className="flex min-h-[150px] flex-1 flex-col rounded-2xl border border-[#262626] bg-[#141414] p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
            <Terminal className="h-3.5 w-3.5 text-blue-400" />
            <span>Packet Monitor ({packets.length}/20)</span>
          </div>
          <button
            type="button"
            onClick={() => {
              trigger();
              onClearLog();
            }}
            className="flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-300"
          >
            <Trash2 className="h-3 w-3" />
            <span>Clear</span>
          </button>
        </div>
        <div className="thin-scrollbar flex-1 space-y-1 overflow-y-auto rounded-xl border border-[#262626] bg-[#0a0a0a] p-2 font-mono text-[11px]">
          {packets.length === 0 ? (
            <div className="py-4 text-center text-neutral-600">
              No outgoing packets yet...
            </div>
          ) : (
            packets.map((entry) => (
              <div key={entry.id} className="flex items-start gap-2 leading-tight">
                <span
                  className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                    entry.delivered ? 'bg-emerald-400' : 'bg-red-400/70'
                  }`}
                />
                <span className="break-all text-neutral-300">{entry.json}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
