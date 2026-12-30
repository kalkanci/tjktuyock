import React, { useEffect, useRef } from 'react';
import { AgentLog } from '../types';
import { Terminal } from 'lucide-react';

interface TerminalLogProps {
  logs: AgentLog[];
}

export const TerminalLog: React.FC<TerminalLogProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="rounded-[26px] bg-[#09110E] border border-emerald-400/20 overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
      <div className="px-4 py-2.5 bg-[#101C17] border-b border-emerald-300/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono font-bold text-emerald-300 tracking-wide">
            AJAN GÜNLÜĞÜ
          </span>
        </div>
        <Terminal className="text-emerald-400/70" size={14} />
      </div>
      <div className="p-4 font-mono text-xs h-56 overflow-y-auto space-y-2">
        {logs.map((log) => (
          <div key={log.id} className="flex items-start gap-2.5 animate-m3-pop leading-relaxed">
            <span className="text-emerald-200/40 shrink-0">[{log.timestamp}]</span>
            <span className={log.type === 'success' ? 'text-emerald-300 font-bold' : log.type === 'warning' ? 'text-amber-300' : 'text-sky-200'}>
              &gt; {log.message}
            </span>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-emerald-200/40 italic">
            Ajan hazır bekliyor. Taramayı başlattığınızda canlı akış burada görünür.
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
