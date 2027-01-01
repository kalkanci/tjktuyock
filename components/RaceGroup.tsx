import React, { useState } from 'react';
import { Race, Runner } from '../types';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

interface RaceGroupProps {
  race: Race;
  index?: number;
}

export const getStrengthMeta = (runner: Runner) => {
  const pct = Math.max(0, Math.min(100, Math.round(runner.confidence || 0)));
  if (runner.is_banko) {
    return { pct, label: 'Banko Tek', isAccent: true };
  }
  if (pct >= 80) {
    return { pct, label: 'Çok Güçlü', isAccent: true };
  }
  if (pct >= 68) {
    return { pct, label: 'İyi Şans', isAccent: false };
  }
  return { pct, label: 'Sürpriz', isAccent: false };
};

export const simplifyReason = (raw: string): string => {
  if (!raw) return 'Canlı TJK verilerine göre öne çıkan safkan.';
  const parts: string[] = [];

  if (/AGF/i.test(raw)) {
    const m = raw.match(/AGF[^0-9]*([0-9.,]+%?)/i);
    parts.push(m ? `Favori (${m[1]})` : 'Favori');
  }
  if (/\bHP\b|Handikap/i.test(raw)) {
    const m = raw.match(/HP[^0-9]*([0-9]+)/i);
    parts.push(m ? `Form ${m[1]}` : 'Yüksek form');
  }
  const jockeyMatch = raw.match(/Jokey[:\s]+([^·•|,\n]+)/i);
  if (jockeyMatch && jockeyMatch[1]) {
    parts.push(jockeyMatch[1].trim());
  }

  if (parts.length > 0) return parts.join(' · ');

  return raw
    .replace(/\bAGF\b/g, 'Favori')
    .replace(/\bHP\b/g, 'Form')
    .replace(/\bKGS\b/g, 'Ara');
};

export const RaceGroup: React.FC<RaceGroupProps> = ({ race }) => {
  const [expanded, setExpanded] = useState(false);
  const [copiedBet, setCopiedBet] = useState<string | null>(null);

  const isFinished = race.status === 'FINISHED';
  const isRunning = race.status === 'RUNNING';
  const banko = race.runners.find((r) => r.is_banko);

  const sortedRunners = [...race.runners].sort(
    (a, b) => (b.confidence || 0) - (a.confidence || 0)
  );
  const quickPickNumbers = banko
    ? [banko.horse_no]
    : sortedRunners.slice(0, 3).map((r) => r.horse_no);

  const statusColor = isFinished
    ? race.success_rate === 'HIT'
      ? '#34D399'
      : race.success_rate === 'CLOSE'
        ? '#FBBF24'
        : '#F87171'
    : isRunning
      ? '#FBBF24'
      : 'var(--app-text-subtle)';

  const statusText = isFinished
    ? race.success_rate === 'HIT'
      ? `Tuttu (#${race.actual_winner_no})`
      : race.success_rate === 'CLOSE'
        ? `İlk 3 (#${race.actual_winner_no})`
        : `Kazanan #${race.actual_winner_no}`
    : isRunning
      ? 'Canlı'
      : race.time;

  const handleCopyBet = async (label: string) => {
    try {
      await navigator.clipboard.writeText(
        `${race.city} ${race.race_no}. Koşu — ${label}`
      );
      setCopiedBet(label);
      setTimeout(() => setCopiedBet(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <article className="glass-card rounded-[16px] overflow-hidden">
      {/* Kompakt Tek Satır Özet (Dokununca açılır) */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="type-body font-bold text-primary truncate">
              {race.city} {race.race_no}. Koşu
            </span>
            <span className="type-meta font-mono text-subtle shrink-0">
              {race.time}
            </span>
          </div>
          <div className="type-meta font-semibold text-accent font-mono">
            {banko
              ? `Tek: #${banko.horse_no} ${banko.horse_name}`
              : `Oyna: ${quickPickNumbers.join(' - ')}`}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className="type-meta font-mono font-bold"
            style={{ color: statusColor }}
          >
            {statusText}
          </span>
          {expanded ? (
            <ChevronUp size={16} className="text-muted" />
          ) : (
            <ChevronDown size={16} className="text-muted" />
          )}
        </div>
      </button>

      {/* Açılır Detay: Öne Çıkan Atlar & Tekli Bahisler */}
      {expanded && (
        <div
          className="px-4 pb-4 pt-2 space-y-3 border-t border-white/10"
          style={{ background: 'rgba(0, 0, 0, 0.16)' }}
        >
          <div className="divide-y divide-white/10">
            {sortedRunners.slice(0, 4).map((runner, idx) => {
              const isWinner =
                isFinished && race.actual_winner_no === runner.horse_no;
              const strength = getStrengthMeta(runner);
              return (
                <div
                  key={`${runner.horse_no}-${idx}`}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`type-body font-mono font-extrabold w-6 text-center shrink-0 ${
                        isWinner || runner.is_banko ? 'text-accent' : 'text-primary'
                      }`}
                    >
                      {runner.horse_no}
                    </span>
                    <div className="min-w-0">
                      <div className="type-body font-semibold text-primary truncate">
                        {runner.horse_name}
                        {isWinner ? ' (1.)' : ''}
                      </div>
                      <div className="type-meta text-muted truncate">
                        {strength.label} · {simplifyReason(runner.reason)}
                      </div>
                    </div>
                  </div>
                  <span className="type-meta font-mono font-bold text-accent shrink-0">
                    %{strength.pct}
                  </span>
                </div>
              );
            })}
          </div>

          {race.bets && race.bets.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {race.bets.map((bet, i) => {
                const label = `${bet.type}: ${bet.combination}`;
                const isCopied = copiedBet === label;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleCopyBet(label)}
                    className={`h-8 px-3 rounded-[8px] type-meta font-semibold inline-flex items-center gap-2 ${
                      isCopied ? 'glass-pill-active' : 'glass-pill'
                    }`}
                  >
                    <span className="text-muted">{bet.type}</span>
                    <span className="font-mono font-bold text-primary">
                      {bet.combination}
                    </span>
                    {isCopied ? (
                      <Check size={12} className="text-accent" />
                    ) : (
                      <Copy size={12} className="text-subtle" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
};
