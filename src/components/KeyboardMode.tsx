import React, { useState } from 'react';
import { Send, Delete, CornerDownLeft, Eraser, Globe, Youtube, Tv } from 'lucide-react';
import type { KeyCode } from '../transport';
import { feedback } from '../feedback';

interface KeyboardModeProps {
  onSendKey: (code: KeyCode) => void;
  onSendText: (value: string) => void;
}

const QUICK_CHIPS = [
  { label: 'YouTube', value: 'https://www.youtube.com', icon: Youtube },
  { label: 'JioCinema', value: 'https://www.jiocinema.com', icon: Tv },
  { label: 'Browser', value: 'https://www.google.com', icon: Globe },
];

export const KeyboardMode: React.FC<KeyboardModeProps> = ({ onSendKey, onSendText }) => {
  const [text, setText] = useState('');

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim()) return;
    feedback.trigger();
    onSendText(text);
    setText('');
  };

  const handleQuickChip = (value: string) => {
    feedback.trigger();
    onSendText(value);
  };

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-4">
      <div className="space-y-4">
        {/* Input Card */}
        <form onSubmit={handleSend} className="space-y-3">
          <div className="rounded-2xl border border-[#262626] bg-[#141414] p-3 focus-within:border-blue-500/70">
            <label htmlFor="smart-keyboard-input" className="mb-1.5 block text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
              Smart Text Input
            </label>
            <textarea
              id="smart-keyboard-input"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type search query, password, or URL..."
              className="w-full resize-none bg-transparent text-base text-white placeholder-neutral-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!text.trim()}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 font-semibold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#1a1a1a] disabled:text-neutral-600"
          >
            <Send className="h-4 w-4" />
            <span>Send Text</span>
          </button>
        </form>

        {/* Control Keys Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              feedback.trigger();
              onSendKey('BACKSPACE');
            }}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#262626] bg-[#141414] text-xs font-medium text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10"
          >
            <Delete className="h-4 w-4" />
            <span>Backspace</span>
          </button>

          <button
            type="button"
            onClick={() => {
              feedback.trigger();
              onSendKey('OK');
            }}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#262626] bg-[#141414] text-xs font-medium text-neutral-200 transition-all active:scale-95 active:border-blue-500/50 active:bg-blue-500/10"
          >
            <CornerDownLeft className="h-4 w-4" />
            <span>Enter (OK)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              feedback.trigger();
              setText('');
            }}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-[#262626] bg-[#141414] text-xs font-medium text-neutral-300 transition-all active:scale-95 active:border-red-500/40 active:bg-red-500/10 active:text-red-300"
          >
            <Eraser className="h-4 w-4" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Quick-Send Chips */}
      <div className="rounded-2xl border border-[#262626] bg-[#141414] p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
          Quick-Send URLs & Apps
        </div>
        <div className="grid grid-cols-3 gap-2">
          {QUICK_CHIPS.map((chip) => {
            const Icon = chip.icon;
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleQuickChip(chip.value)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#262626] bg-[#0f0f0f] py-3 text-xs font-medium text-neutral-200 transition-all active:scale-95 active:border-blue-500 active:bg-blue-500/15 active:text-blue-400"
              >
                <Icon className="h-4 w-4 text-blue-400" />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
