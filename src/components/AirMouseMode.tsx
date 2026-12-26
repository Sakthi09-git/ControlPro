import React, { useEffect, useRef, useState } from 'react';
import { Compass, MousePointerClick, ArrowLeft, RotateCcw } from 'lucide-react';
import type { KeyCode } from '../transport';
import { feedback } from '../feedback';

interface AirMouseModeProps {
  onSendMouseMove: (dx: number, dy: number) => void;
  onSendMouseClick: () => void;
  onSendMouseScroll: (delta: number) => void;
  onSendKey: (code: KeyCode) => void;
}

export const AirMouseMode: React.FC<AirMouseModeProps> = ({
  onSendMouseMove,
  onSendMouseClick,
  onSendMouseScroll,
  onSendKey,
}) => {
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroError, setGyroError] = useState<string | null>(null);
  const [sensitivity, setSensitivity] = useState(1.4);
  const [touchCount, setTouchCount] = useState(0);

  // Touch tracking refs
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);
  const lastTwoFingerYRef = useRef<number | null>(null);
  const scrollAccumRef = useRef(0);
  const tapCandidateRef = useRef<{ time: number; dist: number } | null>(null);

  // Pointer fallback for desktop mouse testing
  const mouseDownRef = useRef<{ x: number; y: number; time: number; dist: number } | null>(null);

  // Gyro tracking refs
  const prevAnglesRef = useRef<{ beta: number; gamma: number } | null>(null);
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  useEffect(() => {
    if (!gyroEnabled) {
      prevAnglesRef.current = null;
      return;
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      if (!prevAnglesRef.current) {
        prevAnglesRef.current = { beta: e.beta, gamma: e.gamma };
        return;
      }

      let dGamma = e.gamma - prevAnglesRef.current.gamma;
      const dBeta = e.beta - prevAnglesRef.current.beta;

      // Guard against wrap-around spikes at +-90/180
      if (Math.abs(dGamma) > 45) dGamma = 0;

      prevAnglesRef.current = { beta: e.beta, gamma: e.gamma };

      const scale = sensitivityRef.current * 4.2;
      const dx = dGamma * scale;
      const dy = dBeta * scale;

      if (Math.abs(dx) >= 0.4 || Math.abs(dy) >= 0.4) {
        onSendMouseMove(dx, dy);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [gyroEnabled, onSendMouseMove]);

  const toggleGyro = async () => {
    feedback.trigger();
    setGyroError(null);

    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setGyroError('Gyroscope not supported on this device.');
      return;
    }

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const perm = await DOE.requestPermission();
        if (perm !== 'granted') {
          setGyroError('Motion permission denied.');
          return;
        }
      } catch {
        setGyroError('Could not request motion permission.');
        return;
      }
    }

    prevAnglesRef.current = null;
    setGyroEnabled(true);
  };

  // Touch handlers for multi-touch trackpad
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setTouchCount(e.touches.length);
    if (e.touches.length === 1) {
      const t = e.touches[0];
      lastTouchRef.current = { x: t.clientX, y: t.clientY };
      lastTwoFingerYRef.current = null;
      tapCandidateRef.current = { time: Date.now(), dist: 0 };
    } else if (e.touches.length === 2) {
      const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      lastTwoFingerYRef.current = avgY;
      lastTouchRef.current = null;
      tapCandidateRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && lastTouchRef.current) {
      const t = e.touches[0];
      const dx = (t.clientX - lastTouchRef.current.x) * sensitivity;
      const dy = (t.clientY - lastTouchRef.current.y) * sensitivity;
      lastTouchRef.current = { x: t.clientX, y: t.clientY };

      if (tapCandidateRef.current) {
        tapCandidateRef.current.dist += Math.hypot(dx, dy);
      }
      onSendMouseMove(dx, dy);
    } else if (e.touches.length === 2 && lastTwoFingerYRef.current !== null) {
      const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const dy = avgY - lastTwoFingerYRef.current;
      lastTwoFingerYRef.current = avgY;

      scrollAccumRef.current += dy / 14;
      const intScroll = Math.trunc(scrollAccumRef.current);
      if (intScroll !== 0) {
        scrollAccumRef.current -= intScroll;
        onSendMouseScroll(-intScroll);
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    setTouchCount(e.touches.length);
    if (e.touches.length === 0) {
      if (
        tapCandidateRef.current &&
        Date.now() - tapCandidateRef.current.time < 220 &&
        tapCandidateRef.current.dist < 10
      ) {
        feedback.trigger();
        onSendMouseClick();
      }
      lastTouchRef.current = null;
      lastTwoFingerYRef.current = null;
      tapCandidateRef.current = null;
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      lastTouchRef.current = { x: t.clientX, y: t.clientY };
      lastTwoFingerYRef.current = null;
    }
  };

  // Mouse fallback for desktop preview
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseDownRef.current = { x: e.clientX, y: e.clientY, time: Date.now(), dist: 0 };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mouseDownRef.current || e.buttons !== 1) return;
    const dx = (e.clientX - mouseDownRef.current.x) * sensitivity;
    const dy = (e.clientY - mouseDownRef.current.y) * sensitivity;
    mouseDownRef.current.x = e.clientX;
    mouseDownRef.current.y = e.clientY;
    mouseDownRef.current.dist += Math.hypot(dx, dy);
    onSendMouseMove(dx, dy);
  };

  const handleMouseUp = () => {
    if (
      mouseDownRef.current &&
      Date.now() - mouseDownRef.current.time < 220 &&
      mouseDownRef.current.dist < 8
    ) {
      feedback.trigger();
      onSendMouseClick();
    }
    mouseDownRef.current = null;
  };

  return (
    <div className="flex h-full w-full flex-col gap-3 px-4 py-3">
      {/* Gyroscope & Sensitivity Bar */}
      <div className="rounded-2xl border border-[#262626] bg-[#141414] p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleGyro}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${
              gyroEnabled
                ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                : 'border-[#262626] bg-[#0f0f0f] text-neutral-300'
            }`}
          >
            <Compass className={`h-4 w-4 ${gyroEnabled ? 'animate-pulse text-blue-400' : ''}`} />
            <span>{gyroEnabled ? 'Gyro Active' : 'Gyro Motion'}</span>
          </button>

          {gyroEnabled && (
            <button
              type="button"
              onClick={() => {
                feedback.trigger();
                prevAnglesRef.current = null;
              }}
              className="flex items-center gap-1 rounded-xl border border-[#262626] bg-[#0f0f0f] px-2.5 py-2 text-xs text-neutral-300 active:scale-95"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Center</span>
            </button>
          )}

          <div className="flex flex-1 items-center justify-end gap-2 pl-2">
            <span className="text-[11px] font-medium text-neutral-500">
              {sensitivity.toFixed(1)}x
            </span>
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={sensitivity}
              onChange={(e) => setSensitivity(parseFloat(e.target.value))}
              aria-label="Pointer sensitivity"
              className="h-1.5 w-24 accent-blue-500"
            />
          </div>
        </div>
        {gyroError && (
          <p className="mt-2 text-xs text-red-400">{gyroError}</p>
        )}
      </div>

      {/* Multi-Touch Trackpad Surface */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        style={{ touchAction: 'none' }}
        className="relative flex flex-1 flex-col items-center justify-center rounded-3xl border border-[#262626] bg-[#141414] transition-colors active:border-blue-500/40"
      >
        <div className="pointer-events-none flex flex-col items-center gap-1.5 text-center">
          <div className="rounded-full border border-[#262626] bg-[#0f0f0f] px-3 py-1 text-[11px] font-medium tracking-wider text-neutral-400 uppercase">
            {touchCount === 2 ? '2-Finger Scroll' : 'Multi-Touch Trackpad'}
          </div>
          <p className="text-xs text-neutral-500">
            1-finger drag to move · Tap to click · 2-finger drag to scroll
          </p>
        </div>
      </div>

      {/* Bottom Click & Back Action Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => {
            feedback.trigger();
            onSendMouseClick();
          }}
          className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] text-xs font-semibold tracking-wide text-neutral-100 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15 active:text-blue-400"
        >
          <MousePointerClick className="h-4 w-4" />
          <span>LEFT CLICK</span>
        </button>

        <button
          type="button"
          onClick={() => {
            feedback.trigger();
            onSendKey('BACK');
          }}
          className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#262626] bg-[#141414] text-xs font-semibold tracking-wide text-neutral-300 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>BACK</span>
        </button>
      </div>
    </div>
  );
};
