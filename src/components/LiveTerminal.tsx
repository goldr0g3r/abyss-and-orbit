import React, { useEffect, useRef, useState } from 'react';
import { TerminalSquare } from 'lucide-react';
import { api } from '../lib/api';
import { TERMINAL_COMMANDS } from '../data/portfolio';

type Line = { kind: 'in' | 'out' | 'err'; text: string };

const SUGGESTIONS = ['help', 'whoami', 'focus', 'projects', 'telemetry', 'uptime'];

export const LiveTerminal: React.FC = () => {
  const [lines, setLines] = useState<Line[]>([
    { kind: 'out', text: 'AP-SYS.01 secure shell · link established' },
    { kind: 'out', text: "type 'help' to list commands — this terminal talks to the live backend." },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [hIdx, setHIdx] = useState(-1);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
  }, [lines]);

  const run = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd || busy) return;
    setHistory((h) => [cmd, ...h].slice(0, 30));
    setHIdx(-1);
    setInput('');
    if (cmd.toLowerCase() === 'clear') {
      setLines([]);
      return;
    }
    setLines((l) => [...l, { kind: 'in', text: cmd }]);
    setBusy(true);
    try {
      const { lines: out } = await api.terminal(cmd);
      setLines((l) => [...l, ...out.map((text) => ({ kind: 'out' as const, text }))]);
    } catch {
      // Offline fallback: static commands still work without the API.
      const key = cmd.toLowerCase().split(/\s+/)[0];
      const fallback = TERMINAL_COMMANDS[key];
      setLines((l) => [
        ...l,
        ...(fallback
          ? fallback.map((text) => ({ kind: 'out' as const, text }))
          : [{ kind: 'err' as const, text: 'link down — backend unreachable (static commands still work)' }]),
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') run(input);
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const n = Math.min(history.length - 1, hIdx + 1);
      if (n >= 0) {
        setHIdx(n);
        setInput(history[n]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const n = hIdx - 1;
      setHIdx(n);
      setInput(n >= 0 ? history[n] : '');
    }
  };

  return (
    <div
      className="rounded-3xl overflow-hidden border border-white/[0.07] bg-[#03060C] shadow-[0_40px_120px_-30px_rgba(45,212,191,0.18)]"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/8 bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#FB7185]/80" />
          <span className="w-3 h-3 rounded-full bg-[#FBBF24]/80" />
          <span className="w-3 h-3 rounded-full bg-[#2DD4BF]/80" />
        </div>
        <div className="flex items-center gap-2 min-w-0 font-whisper text-[11px] text-[#64748B] truncate">
          <TerminalSquare className="w-3.5 h-3.5 text-[#2DD4BF]" />
          anandhu@ap-sys01: ~
        </div>
        <span className="font-whisper text-[10px] text-[#2DD4BF]">{busy ? 'TX…' : 'RX'}</span>
      </div>

      <div ref={bodyRef} className="h-72 sm:h-80 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 font-whisper text-[12.5px] leading-relaxed">
        {lines.map((l, i) => (
          <div
            key={i}
            className={`whitespace-pre-wrap break-words ${
              l.kind === 'in' ? 'text-white mt-2' : l.kind === 'err' ? 'text-[#FB7185]' : 'text-[#8492A6]'
            }`}
          >
            {l.kind === 'in' && <span className="text-[#2DD4BF]">❯ </span>}
            {l.text}
          </div>
        ))}
        <div className="flex items-center mt-2 text-white">
          <span className="text-[#2DD4BF] mr-2">❯</span>
          <label htmlFor="term-input" className="sr-only">
            Terminal command
          </label>
          <input
            id="term-input"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            autoComplete="off"
            spellCheck={false}
            maxLength={80}
            className="flex-1 min-w-0 bg-transparent outline-none caret-[#2DD4BF] text-white text-base sm:text-[12.5px]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-5 py-3 border-t border-white/8">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              run(s);
            }}
            className="px-3.5 py-2 sm:px-3 sm:py-1 rounded-full font-whisper text-[11px] bg-white/[0.04] border border-white/8 text-[#CBD5E1] hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] transition-colors cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
};
