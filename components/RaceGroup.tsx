import React, { useState } from 'react';
import { Race } from '../types';
import { Zap, TrendingUp, Clock, CheckCircle2, Link, Trophy, Flame, Copy, Check } from 'lucide-react';

interface RaceGroupProps {
  race: Race;
  index?: number;
}

const safeHostname = (rawUrl: string): string => {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
};

export const RaceGroup: React.FC<RaceGroupProps> = ({ race, index = 0 }) => {
  const [copiedBet, setCopiedBet] = useState<string | null>(null);
  const isFinished = race.status === 'FINISHED';
  const isRunning = race.status === 'RUNNING';
  const banko = race.runners.find((r) => r.is_banko);

  const handleCopyBet = async (label: string) => {
    try {
      await navigator.clipboard.writeText(`${race.city} ${race.race_no}. Koşu — ${label}`);
      setCopiedBet(label);
      setTimeout(() => setCopiedBet(null), 1600);
    } catch {}
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 75, 450)}ms` }}
      className={`m3-card-lift animate-m3-enter rounded-[30px] overflow-hidden border relative ${
        isFinished
          ? 'bg-white/70 dark:bg-[#121C18]/85 border-emerald-950/10 dark:border-emerald-200/10 shadow-md'
          : isRunning
            ? 'bg-white dark:bg-[#172620] border-amber-400/50 shadow-[0_18px_50px_rgba(251,191,36,0.16)]'
            : 'bg-white dark:bg-[#16231D] border-emerald-950/10 dark:border-emerald-300/15 shadow-[0_14px_44px_rgba(0,0,0,0.08)] dark:shadow-[0_18px_52px_rgba(0,0,0,0.4)]'
      }`}
    >
      <div className="px-5 py-4 bg-emerald-950/[0.03] dark:bg-[#0F1814]/80 border-b border-emerald-950/10 dark:border-emerald-200/10 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3.5">
          <div className={`w-12 h-12 rounded-[18px] flex flex-col items-center justify-center font-extrabold leading-none border transition-transform duration-300 hover:scale-110 ${isFinished ? 'bg-emerald-950/10 dark:bg-[#1E2B25] text-emerald-950/60 dark:text-[#8CA89A] border-transparent' : isRunning ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border-amber-400/40' : 'bg-emerald-500/15 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'}`}>
            <span className="text-base">{race.race_no}.</span>
            <span className="text-[9px] tracking-widest opacity-80">KOŞU</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-extrabold text-emerald-950 dark:text-[#ECF8F1]">{race.city}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/5 dark:bg-white/5 text-xs font-mono font-bold text-emerald-900/75 dark:text-[#BDD4C8]">
                <Clock size={11} />
                {race.time}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              {isRunning && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  Koşu Devam Ediyor
                </span>
              )}
              {isFinished && race.success_rate && (
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-extrabold tracking-wide ${race.success_rate === 'HIT' ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : race.success_rate === 'CLOSE' ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300' : 'bg-red-500/15 text-red-600 dark:text-red-300'}`}>
                  {race.success_rate === 'HIT' ? 'TAHMİN TUTTU' : race.success_rate === 'CLOSE' ? 'YAKIN SONUÇ' : 'TUTMADI'}
                </span>
              )}
              {!isFinished && !isRunning && (
                <span className="text-[11px] text-emerald-900/55 dark:text-[#89A596] font-medium">{race.runners.length} öne çıkan safkan</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isFinished && banko && (
            <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 dark:bg-emerald-400/15 px-3 py-1.5 rounded-full border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
              <Zap size={12} className="text-emerald-600 dark:text-emerald-400 fill-current" />
              <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 tracking-wide">BANKO VAR</span>
            </div>
          )}
          {isFinished && (
            <span className="px-3 py-1 rounded-full bg-emerald-950/5 dark:bg-white/5 text-[10px] text-emerald-900/60 dark:text-[#8CA89A] uppercase font-extrabold tracking-widest">Sonuçlandı</span>
          )}
        </div>
      </div>
      {isFinished && race.actual_winner_no !== undefined && (
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-400/20 via-amber-300/10 to-transparent border-b border-amber-400/25 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-amber-400 text-[#3B2500] font-black flex items-center justify-center text-base shadow-[0_0_22px_rgba(251,191,36,0.55)] shrink-0">
            {race.actual_winner_no}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-amber-700 dark:text-amber-300 font-extrabold uppercase tracking-wider flex items-center gap-1.5">
              <Trophy size={13} />
              Resmi Kazanan
            </div>
            {race.result_summary && <p className="text-xs text-emerald-950/80 dark:text-[#C5DBD0] mt-0.5 leading-snug">{race.result_summary}</p>}
          </div>
        </div>
      )}
      <div className="divide-y divide-emerald-950/8 dark:divide-emerald-200/8">
        {race.runners.map((runner, idx) => {
          const isWinner = isFinished && race.actual_winner_no === runner.horse_no;
          const clampedConfidence = Math.max(0, Math.min(100, runner.confidence || 0));
          return (
            <div key={`${runner.horse_no}-${idx}`} className={`p-4 sm:px-5 transition-all duration-300 ${isWinner ? 'bg-amber-400/10' : 'hover:bg-emerald-500/[0.06] dark:hover:bg-emerald-400/[0.06]'}`}>
              <div className="flex items-start gap-3.5">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black font-mono border shrink-0 transition-transform duration-300 hover:scale-110 ${isWinner ? 'bg-amber-400 text-[#3B2500] border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]' : runner.is_banko ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] border-transparent shadow-[0_0_16px_rgba(16,185,129,0.4)]' : runner.is_surprise ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40' : 'bg-emerald-950/5 dark:bg-[#1E2E27] text-emerald-950 dark:text-[#D1E5DA] border-emerald-950/15 dark:border-emerald-200/15'}`}>
                  {runner.horse_no}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`font-extrabold text-sm tracking-tight ${isWinner ? 'text-amber-700 dark:text-amber-300' : runner.is_banko ? 'text-emerald-700 dark:text-emerald-300' : 'text-emerald-950 dark:text-[#ECF8F1]'}`}>{runner.horse_name}</h4>
                      {runner.is_banko && <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"><Zap size={10} />BANKO</span>}
                      {runner.is_surprise && <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300"><Flame size={10} />SÜRPRİZ</span>}
                      {isWinner && <CheckCircle2 size={16} className="text-amber-500 dark:text-amber-400" />}
                    </div>
                    {!isFinished && (
                      <div className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300">
                        <TrendingUp size={13} />
                        <span>%{clampedConfidence}</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-emerald-950/65 dark:text-[#9BB5A7] mt-1 leading-relaxed">{runner.reason}</p>
                  {!isFinished && (
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
                      <div style={{ width: `${clampedConfidence}%`, animationDelay: `${idx * 100 + 180}ms` }} className={`h-full rounded-full animate-m3-bar ${runner.is_banko ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : runner.is_surprise ? 'bg-gradient-to-r from-amber-500 to-yellow-300' : 'bg-gradient-to-r from-emerald-600/80 to-emerald-400/80'}`} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {race.bets && race.bets.length > 0 && (
        <div className="px-5 py-3.5 bg-emerald-950/[0.025] dark:bg-[#0F1814]/70 border-t border-emerald-950/10 dark:border-emerald-200/10">
          <h5 className="text-[10px] font-extrabold text-emerald-900/55 dark:text-[#8CA89A] uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
            <Zap size={11} className="text-emerald-600 dark:text-emerald-400" />
            Önerilen Bahisler (Kopyalamak İçin Dokunun)
          </h5>
          <div className="flex flex-wrap gap-2">
            {race.bets.map((bet, i) => {
              const label = `${bet.type}: ${bet.combination}`;
              const isCopied = copiedBet === label;
              return (
                <button key={i} type="button" onClick={() => handleCopyBet(label)} className={`m3-pill-press inline-flex items-center rounded-full overflow-hidden border text-xs ${isCopied ? 'border-emerald-400 bg-emerald-500 text-[#003824]' : 'border-emerald-950/15 dark:border-emerald-200/15 bg-white dark:bg-[#1B2B24]'}`}>
                  <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${isCopied ? 'bg-black/10' : 'bg-emerald-950/5 dark:bg-white/5 text-emerald-900/70 dark:text-[#A4BFB1]'}`}>{bet.type}</span>
                  <span className="px-2.5 py-1 font-mono font-extrabold flex items-center gap-1.5">{bet.combination}{isCopied ? <Check size={11} /> : <Copy size={11} className="opacity-45" />}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {race.sources && race.sources.length > 0 && (
        <div className="px-5 py-2.5 bg-emerald-950/[0.04] dark:bg-[#0B120F] border-t border-emerald-950/10 dark:border-emerald-200/10 flex items-center gap-2">
          <Link size={11} className="text-emerald-700/60 dark:text-[#7F9B8D] shrink-0" />
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {race.sources.map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline whitespace-nowrap">
                {safeHostname(src)}
              </a>
            ))}
          </div>
        </div>
      )}
    </article>
  );
};
