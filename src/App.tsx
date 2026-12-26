import React, { useEffect, useState } from 'react';
import {
  Tv,
  Keyboard,
  Gamepad2,
  MousePointer2,
  SlidersHorizontal,
  Clock,
} from 'lucide-react';
import { useTransport } from './transport';
import { feedback } from './feedback';
import { TvRemoteMode } from './components/TvRemoteMode';
import { KeyboardMode } from './components/KeyboardMode';
import { GamepadMode } from './components/GamepadMode';
import { AirMouseMode } from './components/AirMouseMode';
import { ExtrasMode } from './components/ExtrasMode';

type ModeId = 'remote' | 'keyboard' | 'gamepad' | 'airmouse' | 'extras';

const NAV_ITEMS: { id: ModeId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'remote', label: 'Remote', icon: Tv },
  { id: 'keyboard', label: 'Keyboard', icon: Keyboard },
  { id: 'gamepad', label: 'Gamepad', icon: Gamepad2 },
  { id: 'airmouse', label: 'Mouse', icon: MousePointer2 },
  { id: 'extras', label: 'Extras', icon: SlidersHorizontal },
];

export function App() {
  const [activeMode, setActiveMode] = useState<ModeId>('remote');
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

  const {
    url,
    state,
    packets,
    connect,
    disconnect,
    sendKey,
    sendText,
    sendMouseMove,
    sendMouseClick,
    sendMouseScroll,
    clearLog,
  } = useTransport();

  // Connect on initial load
  useEffect(() => {
    connect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepSecondsLeft === null) return;
    if (sleepSecondsLeft <= 0) {
      sendKey('MUTE');
      window.setTimeout(() => sendKey('HOME'), 150);
      setSleepSecondsLeft(null);
      return;
    }
    const timer = window.setInterval(() => {
      setSleepSecondsLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepSecondsLeft, sendKey]);

  const handleSetSleepMinutes = (minutes: number | null) => {
    setSleepSecondsLeft(minutes === null ? null : minutes * 60);
  };

  const statusConfig =
    state === 'connected'
      ? {
          dot: 'bg-emerald-400',
          pill: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
          label: 'Connected',
        }
      : state === 'connecting'
        ? {
            dot: 'bg-amber-400 animate-pulse',
            pill: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
            label: 'Connecting',
          }
        : {
            dot: 'bg-red-400',
            pill: 'border-red-500/30 bg-red-500/10 text-red-400',
            label: 'Offline',
          };

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#262626] bg-[#0a0a0a]/90 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold tracking-tight text-white">
            JioControl
          </span>
          <span className="rounded-md border border-blue-500/40 bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-blue-400">
            PRO
          </span>
        </div>

        <div className="flex items-center gap-2">
          {sleepSecondsLeft !== null && (
            <button
              type="button"
              onClick={() => {
                feedback.trigger();
                setActiveMode('extras');
              }}
              className="flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-1 font-mono text-[11px] font-medium text-blue-400"
            >
              <Clock className="h-3 w-3" />
              <span>{Math.ceil(sleepSecondsLeft / 60)}m</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              feedback.trigger();
              setActiveMode('extras');
            }}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all active:scale-95 ${statusConfig.pill}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusConfig.dot}`} />
            <span>{statusConfig.label}</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative flex-1 overflow-hidden">
        <div key={activeMode} className="h-full w-full animate-[fadeIn_140ms_ease-out]">
          {activeMode === 'remote' && (
            <TvRemoteMode onSendKey={sendKey} onSendText={sendText} />
          )}
          {activeMode === 'keyboard' && (
            <KeyboardMode onSendKey={sendKey} onSendText={sendText} />
          )}
          {activeMode === 'gamepad' && (
            <GamepadMode onSendKey={sendKey} onSendMouseMove={sendMouseMove} />
          )}
          {activeMode === 'airmouse' && (
            <AirMouseMode
              onSendMouseMove={sendMouseMove}
              onSendMouseClick={sendMouseClick}
              onSendMouseScroll={sendMouseScroll}
              onSendKey={sendKey}
            />
          )}
          {activeMode === 'extras' && (
            <ExtrasMode
              wsUrl={url}
              wsState={state}
              packets={packets}
              sleepSecondsLeft={sleepSecondsLeft}
              onConnect={connect}
              onDisconnect={disconnect}
              onClearLog={clearLog}
              onSetSleepMinutes={handleSetSleepMinutes}
              onSendKey={sendKey}
            />
          )}
        </div>
      </main>

      {/* Persistent Bottom Navigation Bar */}
      <nav className="grid h-16 shrink-0 grid-cols-5 border-t border-[#262626] bg-[#141414]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (activeMode !== item.id) {
                  feedback.trigger();
                  setActiveMode(item.id);
                }
              }}
              className={`relative flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-blue-400' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-blue-500" />
              )}
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
