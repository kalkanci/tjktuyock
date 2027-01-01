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
    return {
      pct,
      label: 'Banko Tek',
      isAccent: true,
    };
  }
  if (pct >= 80) {
    return {
      pct,
      label: 'Çok Güçlü',
      isAccent: true,
    };
  }
  if (pct >= 68) {
    return {
      pct,
      label: 'İyi Şans',
      isAccent: false,
    };
  }
  return {
    pct,
    label: 'Sürpriz',
    isAccent: false,
  };
};

export const simplifyReason = (raw: string): string => {
  if (!raw) return 'Canlı TJK verilerine göre öne çıkan safkan.';
  const parts: string[] = [];

  if (/AGF/i.test(raw)) {
    const m = raw.match(/AGF[^0-9]*([0-9.,]+%?)/i);
    parts.push(m ? `Halk favorisi (${m[1]})` : 'Halk favorilerinden');
  }
  if (/\bHP\b|Handikap/i.test(raw)) {
    const m = raw.match(/HP[^0-9]*([0-9]+)/i);
    parts.push(m ? `Form puanı ${m[1]}` : 'Yüksek form puanı');
  }
  if (/Son\s*6|son yarış|form/i.test(raw)) {
    parts.push('Son yarışları istikrarlı');
  }
  if (/KGS/i.test(raw)) {
    parts.push('Koşu aralığı uygun');
  }
  const jockeyMatch = raw.match(/Jokey[:\s]+([^·•|,\n]+)/i);
  if (jockeyMatch && jockeyMatch[1]) {
    parts.push(`Jokey: ${jockeyMatch[1].trim()}`);
  }

  if (parts.length > 0) {
    return parts.join(' · ');
  }

  return raw
    .replace(/\bAGF\b/g, 'Halk Favorisi')
    .replace(/\bHP\b/g, 'Form Puanı')
    .replace(/\bKGS\b/g, 'Koşu Aralığı');
};

export const RaceGroup: React.FC<RaceGroupProps> = ({ race, index = 0 }) => {
  const [copiedBet, setCopiedBet] = useState<string | null>(null);
  const [showAllRunners, setShowAllRunners] = useState<boolean>(false);
  const [showAllBets, setShowAllBets] = useState<boolean>(false);

  const isFinished = race.status === 'FINISHED';
  const isRunning = race.status === 'RUNNING';
  const banko = race.runners.find((r) => r.is_banko);

  const sortedRunners = [...race.runners].sort(
    (a, b) => (b.confidence || 0) - (a.confidence || 0)
  );
  const topPick = sortedRunners[0];
  const quickPickNumbers = banko
    ? [banko.horse_no]
    : sortedRunners.slice(0, 3).map((r) => r.horse_no);

  const winnerRunner =
    isFinished && race.actual_winner_no !== undefined
      ? race.runners.find((r) => r.horse_no === race.actual_winner_no)
      : undefined;

  const visibleRunners =
    showAllRunners || race.runners.length <= 3
      ? race.runners
      : race.runners.slice(0, 3);

  const visibleBets =
    !race.bets || race.bets.length <= 2 || showAllBets
      ? race.bets || []
      : race.bets.slice(0, 2);

  const handleCopyBet = async (label: string) => {
    try {
      await navigator.clipboard.writeText(
        `${race.city} ${race.race_no}. Koşu — ${label}`
      );
      setCopiedBet(label);
      setTimeout(() => setCopiedBet(null), 1800);
    } catch {
      // Kopyalama desteklenmiyorsa yoksay
    }
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 40, 240)}ms` }}
      className="glass-card animate-enter rounded-[24px] p-4 space-y-4"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className="w-12 h-12 rounded-[16px] flex items-center justify-center font-mono type-title font-extrabold shrink-0"
            style={{
              background: banko ? 'var(--accent-bg)' : 'var(--glass-inset)',
              border: `1px solid ${
                banko ? 'var(--accent-border)' : 'var(--glass-border)'
              }`,
              color: banko ? 'var(--accent)' : 'var(--app-text)',
            }}
          >
            {race.race_no}
          </div>
          <div className="min-w-0">
            <h3 className="type-body font-bold text-primary truncate">
              {race.city} · {race.race_no}. Koşu
            </h3>
            <div className="type-meta font-medium text-muted flex items-center gap-2">
              <span className="font-mono">{race.time}</span>
              {isRunning && <span className="text-accent font-semibold">Canlı</span>}
              {isFinished && race.success_rate && (
                <span
                  className={`font-semibold ${
                    race.success_rate === 'HIT' || race.success_rate === 'CLOSE'
                      ? 'text-accent'
                      : 'text-subtle'
                  }`}
                >
                  {race.success_rate === 'HIT'
                    ? '1. Tuttu'
                    : race.success_rate === 'CLOSE'
                      ? "İlk 3'te"
                      : 'Tutmadı'}
                </span>
              )}
            </div>
          </div>
        </div>

        {!isFinished && quickPickNumbers.length > 0 && (
          <div
            className="px-4 py-2 rounded-[16px] shrink-0 text-right"
            style={{
              background: banko ? 'var(--accent-bg)' : 'var(--glass-inset)',
              border: `1px solid ${
                banko ? 'var(--accent-border)' : 'var(--glass-border)'
              }`,
            }}
          >
            <div className="type-meta font-semibold text-muted uppercase">
              {banko ? 'Tek' : 'Öneri'}
            </div>
            <div className="type-body font-mono font-extrabold text-accent">
              {quickPickNumbers.join('-')}
            </div>
          </div>
        )}
      </div>

      {isFinished && race.actual_winner_no !== undefined && (
        <div
          className="p-4 rounded-[16px] space-y-2"
          style={{
            background: 'var(--glass-inset)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2 type-body font-semibold">
            <span className="text-muted">Resmi Kazanan</span>
            <span className="font-mono font-bold text-accent">
              #{race.actual_winner_no} {winnerRunner ? winnerRunner.horse_name : ''}
            </span>
          </div>
          {topPick && (
            <div className="flex items-center justify-between gap-2 type-meta font-medium text-muted">
              <span>1. Tahmin</span>
              <span className="font-mono text-primary">
                #{topPick.horse_no} {topPick.horse_name}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        {visibleRunners.map((runner, idx) => {
          const isWinner = isFinished && race.actual_winner_no === runner.horse_no;
          const strength = getStrengthMeta(runner);
          const plainReason = simplifyReason(runner.reason);

          return (
            <div
              key={`${runner.horse_no}-${idx}`}
              className="p-4 rounded-[16px] space-y-2"
              style={{
                background:
                  isWinner || runner.is_banko
                    ? 'var(--accent-bg)'
                    : 'var(--glass-inset)',
                border: `1px solid ${
                  isWinner || runner.is_banko
                    ? 'var(--accent-border)'
                    : 'var(--glass-border)'
                }`,
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`type-title font-mono font-extrabold shrink-0 ${
                      isWinner || runner.is_banko ? 'text-accent' : 'text-primary'
                    }`}
                  >
                    {runner.horse_no}
                  </span>
                  <div className="min-w-0">
                    <div className="type-body font-bold text-primary truncate">
                      {runner.horse_name}
                    </div>
                    <div className="type-meta font-semibold text-muted">
                      {isWinner ? '1. Geldi · ' : ''}
                      {strength.label}
                    </div>
                  </div>
                </div>

                <div className="type-body font-mono font-extrabold text-accent shrink-0">
                  %{strength.pct}
                </div>
              </div>

              <p className="type-meta font-normal text-muted">
                {plainReason}
              </p>
            </div>
          );
        })}
      </div>

      {race.runners.length > 3 && (
        <button
          type="button"
          onClick={() => setShowAllRunners((v) => !v)}
          className="glass-pill w-full h-12 px-4 rounded-[16px] type-meta font-semibold flex items-center justify-center gap-2"
        >
          {showAllRunners ? (
            <>
              <ChevronUp size={16} />
              <span>Daha Az Göster</span>
            </>
          ) : (
            <>
              <ChevronDown size={16} />
              <span>Diğer {race.runners.length - 3} Atı Göster</span>
            </>
          )}
        </button>
      )}

      {race.bets && race.bets.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex flex-wrap gap-2">
            {visibleBets.map((bet, i) => {
              const label = `${bet.type}: ${bet.combination}`;
              const isCopied = copiedBet === label;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleCopyBet(label)}
                  className={`h-12 px-4 rounded-[16px] type-meta font-semibold inline-flex items-center gap-2 ${
                    isCopied ? 'glass-pill-active' : 'glass-pill'
                  }`}
                >
                  <span className="text-muted">{bet.type}</span>
                  <span className="font-mono font-bold text-primary">
                    {bet.combination}
                  </span>
                  {isCopied ? (
                    <Check size={14} className="text-accent" />
                  ) : (
                    <Copy size={14} className="text-subtle" />
                  )}
                </button>
              );
            })}
          </div>

          {race.bets.length > 2 && (
            <button
              type="button"
              onClick={() => setShowAllBets((v) => !v)}
              className="type-meta font-semibold text-accent flex items-center gap-2 py-2"
            >
              {showAllBets ? (
                <>
                  <ChevronUp size={14} />
                  <span>Diğer bahisleri gizle</span>
                </>
              ) : (
                <>
                  <ChevronDown size={14} />
                  <span>+{race.bets.length - 2} bahis seçeneği daha</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
    </article>
  );
};
