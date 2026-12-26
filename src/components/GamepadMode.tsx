import React, { useEffect, useRef, useState } from 'react';
import type { KeyCode } from '../transport';
import { feedback } from '../feedback';

interface GamepadModeProps {
  onSendKey: (code: KeyCode) => void;
  onSendMouseMove: (dx: number, dy: number) => void;
}

type StickMode = 'DPAD' | 'MOUSE';

const JOYSTICK_RADIUS = 56;
const KNOB_RADIUS = 24;
const MAX_OFFSET = JOYSTICK_RADIUS - KNOB_RADIUS + 14;

export const GamepadMode: React.FC<GamepadModeProps> = ({ onSendKey, onSendMouseMove }) => {
  const [stickMode, setStickMode] = useState<StickMode>('DPAD');
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [activeDir, setActiveDir] = useState<KeyCode | null>(null);

  const stickRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const knobRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const dpadRepeatRef = useRef<number | null>(null);
  const lastDirRef = useRef<KeyCode | null>(null);

  const stopLoops = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (dpadRepeatRef.current !== null) {
      window.clearInterval(dpadRepeatRef.current);
      dpadRepeatRef.current = null;
    }
    lastDirRef.current = null;
    setActiveDir(null);
  };

  useEffect(() => {
    return () => stopLoops();
  }, []);

  const getDirectionFromVector = (x: number, y: number): KeyCode | null => {
    const dist = Math.hypot(x, y);
    if (dist < MAX_OFFSET * 0.32) return null;
    if (Math.abs(x) > Math.abs(y)) {
      return x > 0 ? 'DPAD_RIGHT' : 'DPAD_LEFT';
    }
    return y > 0 ? 'DPAD_DOWN' : 'DPAD_UP';
  };

  const updateStickPosition = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_OFFSET) {
      const scale = MAX_OFFSET / dist;
      dx *= scale;
      dy *= scale;
    }
    knobRef.current = { x: dx, y: dy };
    setKnob({ x: dx, y: dy });

    if (stickMode === 'DPAD') {
      const dir = getDirectionFromVector(dx, dy);
      if (dir !== lastDirRef.current) {
        lastDirRef.current = dir;
        setActiveDir(dir);
        if (dpadRepeatRef.current !== null) {
          window.clearInterval(dpadRepeatRef.current);
          dpadRepeatRef.current = null;
        }
        if (dir) {
          feedback.trigger();
          onSendKey(dir);
          dpadRepeatRef.current = window.setInterval(() => {
            if (lastDirRef.current) {
              onSendKey(lastDirRef.current);
            }
          }, 140);
        }
      }
    }
  };

  const startMouseLoop = () => {
    if (rafRef.current !== null) return;
    const step = () => {
      if (pointerIdRef.current === null || stickMode !== 'MOUSE') {
        rafRef.current = null;
        return;
      }
      const { x, y } = knobRef.current;
      const dist = Math.hypot(x, y);
      if (dist > 6) {
        const vx = (x / MAX_OFFSET) * 14;
        const vy = (y / MAX_OFFSET) * 14;
        onSendMouseMove(vx, vy);
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickPosition(e.clientX, e.clientY);
    if (stickMode === 'MOUSE') {
      startMouseLoop();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateStickPosition(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    knobRef.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
    stopLoops();
  };

  const fireBtn = (code: KeyCode) => {
    feedback.trigger();
    onSendKey(code);
  };

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-3">
      {/* Top Shoulder Row: L1 / Mode Toggle / R1 */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => fireBtn('VOL_DOWN')}
          className="flex h-11 flex-1 items-center justify-center rounded-2xl border border-[#262626] bg-[#141414] text-xs font-bold tracking-widest text-neutral-200 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15 active:text-blue-400"
        >
          L1
        </button>

        <button
          type="button"
          onClick={() => {
            feedback.trigger();
            stopLoops();
            setStickMode((m) => (m === 'DPAD' ? 'MOUSE' : 'DPAD'));
          }}
          className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-blue-500/40 bg-blue-500/10 px-3.5 text-[11px] font-semibold tracking-wider text-blue-400 transition-all active:scale-95"
        >
          <span>STICK:</span>
          <span className="text-white">{stickMode}</span>
        </button>

        <button
          type="button"
          onClick={() => fireBtn('VOL_UP')}
          className="flex h-11 flex-1 items-center justify-center rounded-2xl border border-[#262626] bg-[#141414] text-xs font-bold tracking-widest text-neutral-200 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15 active:text-blue-400"
        >
          R1
        </button>
      </div>

      {/* Main Controller Area: Analog Stick + A/B/X/Y */}
      <div className="flex flex-1 flex-col items-center justify-around py-2 sm:flex-row">
        {/* Virtual Analog Joystick */}
        <div className="flex flex-col items-center gap-2">
          <div
            ref={stickRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: 'none' }}
            className="relative flex h-40 w-40 items-center justify-center rounded-full border border-[#262626] bg-[#141414] shadow-[inset_0_0_24px_rgba(0,0,0,0.8)]"
          >
            {/* Crosshair guides */}
            <div className="pointer-events-none absolute inset-x-4 h-px bg-[#262626]" />
            <div className="pointer-events-none absolute inset-y-4 w-px bg-[#262626]" />
            <div
              style={{
                transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
                transition: pointerIdRef.current === null ? 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
              }}
              className={`pointer-events-none flex h-14 w-14 items-center justify-center rounded-full border shadow-lg ${
                activeDir || pointerIdRef.current !== null
                  ? 'border-blue-400 bg-blue-600/90 shadow-blue-500/30'
                  : 'border-[#333333] bg-[#222222]'
              }`}
            >
              <div className="h-4 w-4 rounded-full bg-white/20" />
            </div>
          </div>
          <span className="text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
            {stickMode === 'DPAD' ? '8-Way D-Pad Stick' : 'Analog Cursor Stick'}
          </span>
        </div>

        {/* A / B / X / Y Diamond */}
        <div className="relative h-44 w-44">
          {/* Y (Top) */}
          <button
            type="button"
            onClick={() => fireBtn('MUTE')}
            className="absolute top-0 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border border-[#262626] bg-[#141414] text-base font-bold text-amber-400 transition-all active:scale-90 active:border-amber-400 active:bg-amber-500/20"
          >
            Y
          </button>

          {/* X (Left) */}
          <button
            type="button"
            onClick={() => fireBtn('HOME')}
            className="absolute top-1/2 left-0 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-[#262626] bg-[#141414] text-base font-bold text-blue-400 transition-all active:scale-90 active:border-blue-400 active:bg-blue-500/20"
          >
            X
          </button>

          {/* B (Right) */}
          <button
            type="button"
            onClick={() => fireBtn('BACK')}
            className="absolute top-1/2 right-0 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full border border-[#262626] bg-[#141414] text-base font-bold text-red-400 transition-all active:scale-90 active:border-red-400 active:bg-red-500/20"
          >
            B
          </button>

          {/* A (Bottom) */}
          <button
            type="button"
            onClick={() => fireBtn('OK')}
            className="absolute bottom-0 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border border-[#262626] bg-[#141414] text-base font-bold text-emerald-400 transition-all active:scale-90 active:border-emerald-400 active:bg-emerald-500/20"
          >
            A
          </button>
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="flex justify-center gap-4 text-[11px] text-neutral-500">
        <span>A: OK</span>
        <span>B: Back</span>
        <span>X: Home</span>
        <span>Y: Mute</span>
      </div>
    </div>
  );
};
