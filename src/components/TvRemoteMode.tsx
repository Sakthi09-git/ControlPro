import React, { useRef, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Power,
  VolumeX,
  Home,
  ArrowLeft,
  Menu,
  Hash,
  Plus,
  Minus,
  Delete,
  X,
} from 'lucide-react';
import type { KeyCode } from '../transport';
import { feedback } from '../feedback';

interface TvRemoteModeProps {
  onSendKey: (code: KeyCode) => void;
  onSendText: (value: string) => void;
}

export const TvRemoteMode: React.FC<TvRemoteModeProps> = ({ onSendKey, onSendText }) => {
  const [numpadOpen, setNumpadOpen] = useState(false);
  const repeatTimerRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);

  const stopRepeat = () => {
    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    if (repeatIntervalRef.current !== null) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  };

  const fireKey = (code: KeyCode) => {
    feedback.trigger();
    onSendKey(code);
  };

  const startHoldKey = (code: KeyCode) => {
    stopRepeat();
    fireKey(code);
    repeatTimerRef.current = window.setTimeout(() => {
      repeatIntervalRef.current = window.setInterval(() => {
        fireKey(code);
      }, 115);
    }, 360);
  };

  const fireDigit = (digit: string) => {
    feedback.trigger();
    onSendText(digit);
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-4 py-3">
      {/* Top Utility Row: Power / Mute / Home */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => fireKey('MUTE')}
          aria-label="Power / Standby"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-red-400 transition-all active:scale-95 active:border-red-500/50 active:bg-red-500/10"
        >
          <Power className="h-5 w-5" />
          <span className="text-xs font-medium tracking-wide text-neutral-300">PWR</span>
        </button>

        <button
          type="button"
          onClick={() => fireKey('MUTE')}
          aria-label="Mute"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10 active:text-blue-400"
        >
          <VolumeX className="h-5 w-5" />
          <span className="text-xs font-medium tracking-wide">MUTE</span>
        </button>

        <button
          type="button"
          onClick={() => fireKey('HOME')}
          aria-label="Home"
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10 active:text-blue-400"
        >
          <Home className="h-5 w-5" />
          <span className="text-xs font-medium tracking-wide">HOME</span>
        </button>
      </div>

      {/* Center Circular D-Pad */}
      <div className="flex flex-1 items-center justify-center py-2">
        <div className="relative h-56 w-56 rounded-full border border-[#262626] bg-[#141414] shadow-[0_0_40px_rgba(0,0,0,0.65)] sm:h-64 sm:w-64">
          {/* Up */}
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_UP')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="D-Pad Up"
            className="absolute top-1.5 left-1/2 flex h-16 w-20 -translate-x-1/2 items-center justify-center rounded-t-full text-neutral-300 transition-colors active:bg-blue-500/20 active:text-blue-400"
          >
            <ChevronUp className="h-7 w-7" />
          </button>

          {/* Down */}
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_DOWN')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="D-Pad Down"
            className="absolute bottom-1.5 left-1/2 flex h-16 w-20 -translate-x-1/2 items-center justify-center rounded-b-full text-neutral-300 transition-colors active:bg-blue-500/20 active:text-blue-400"
          >
            <ChevronDown className="h-7 w-7" />
          </button>

          {/* Left */}
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_LEFT')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="D-Pad Left"
            className="absolute top-1/2 left-1.5 flex h-20 w-16 -translate-y-1/2 items-center justify-center rounded-l-full text-neutral-300 transition-colors active:bg-blue-500/20 active:text-blue-400"
          >
            <ChevronLeft className="h-7 w-7" />
          </button>

          {/* Right */}
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_RIGHT')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="D-Pad Right"
            className="absolute top-1/2 right-1.5 flex h-20 w-16 -translate-y-1/2 items-center justify-center rounded-r-full text-neutral-300 transition-colors active:bg-blue-500/20 active:text-blue-400"
          >
            <ChevronRight className="h-7 w-7" />
          </button>

          {/* Center OK */}
          <button
            type="button"
            onClick={() => fireKey('OK')}
            aria-label="OK"
            className="absolute top-1/2 left-1/2 flex h-22 w-22 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#262626] bg-[#1b1b1b] text-sm font-semibold tracking-wider text-white shadow-inner transition-all active:scale-95 active:border-blue-500 active:bg-blue-600"
          >
            OK
          </button>
        </div>
      </div>

      {/* Back / Numpad / Menu Row */}
      <div className="mb-3 grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => fireKey('BACK')}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10 active:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-xs font-medium tracking-wide">BACK</span>
        </button>

        <button
          type="button"
          onClick={() => {
            feedback.trigger();
            setNumpadOpen((v) => !v);
          }}
          className={`flex h-12 items-center justify-center gap-1.5 rounded-2xl border transition-all active:scale-95 ${
            numpadOpen
              ? 'border-blue-500 bg-blue-500/15 text-blue-400'
              : 'border-[#262626] bg-[#141414] text-neutral-200'
          }`}
        >
          <Hash className="h-4 w-4" />
          <span className="text-xs font-medium tracking-wide">123</span>
        </button>

        <button
          type="button"
          onClick={() => fireKey('HOME')}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10 active:text-blue-400"
        >
          <Menu className="h-4 w-4" />
          <span className="text-xs font-medium tracking-wide">MENU</span>
        </button>
      </div>

      {/* Volume +/- & Channel +/- Vertical Rockers */}
      <div className="grid grid-cols-2 gap-3">
        {/* Volume Rocker */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#141414]">
          <button
            type="button"
            onPointerDown={() => startHoldKey('VOL_UP')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="Volume Up"
            className="flex h-12 items-center justify-center text-neutral-200 transition-colors active:bg-blue-500/15 active:text-blue-400"
          >
            <Plus className="h-5 w-5" />
          </button>
          <div className="border-y border-[#262626] py-1 text-center text-[10px] font-semibold tracking-widest text-neutral-500">
            VOL
          </div>
          <button
            type="button"
            onPointerDown={() => startHoldKey('VOL_DOWN')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="Volume Down"
            className="flex h-12 items-center justify-center text-neutral-200 transition-colors active:bg-blue-500/15 active:text-blue-400"
          >
            <Minus className="h-5 w-5" />
          </button>
        </div>

        {/* Channel Rocker */}
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#141414]">
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_UP')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="Channel Up"
            className="flex h-12 items-center justify-center text-neutral-200 transition-colors active:bg-blue-500/15 active:text-blue-400"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <div className="border-y border-[#262626] py-1 text-center text-[10px] font-semibold tracking-widest text-neutral-500">
            CH
          </div>
          <button
            type="button"
            onPointerDown={() => startHoldKey('DPAD_DOWN')}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
            aria-label="Channel Down"
            className="flex h-12 items-center justify-center text-neutral-200 transition-colors active:bg-blue-500/15 active:text-blue-400"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Toggleable 0-9 Numpad Drawer */}
      {numpadOpen && (
        <div className="absolute inset-x-3 bottom-3 z-20 rounded-3xl border border-[#262626] bg-[#111111]/95 p-3 shadow-2xl backdrop-blur-md">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-semibold tracking-wider text-neutral-400 uppercase">
              Channel Numpad
            </span>
            <button
              type="button"
              onClick={() => {
                feedback.trigger();
                setNumpadOpen(false);
              }}
              aria-label="Close Numpad"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#262626] bg-[#1a1a1a] text-neutral-400 active:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => fireDigit(digit)}
                className="flex h-12 items-center justify-center rounded-xl border border-[#262626] bg-[#181818] text-lg font-medium text-white transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/20"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => fireKey('BACKSPACE')}
              aria-label="Backspace"
              className="flex h-12 items-center justify-center rounded-xl border border-[#262626] bg-[#181818] text-neutral-300 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/20"
            >
              <Delete className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => fireDigit('0')}
              className="flex h-12 items-center justify-center rounded-xl border border-[#262626] bg-[#181818] text-lg font-medium text-white transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/20"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => fireKey('OK')}
              className="flex h-12 items-center justify-center rounded-xl border border-blue-500/40 bg-blue-600/20 text-sm font-semibold text-blue-400 transition-all active:scale-95 active:bg-blue-600 active:text-white"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
