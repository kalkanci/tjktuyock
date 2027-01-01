import React, { useState } from 'react';
import { Race, Runner } from '../types';
import {
  Zap,
  Clock,
  CheckCircle2,
  Trophy,
  Flame,
  Copy,
  Check,
  Star,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface RaceGroupProps {
  race: Race;
  index?: number;
}

export const getStrengthMeta = (runner: Runner) => {
  const pct = Math.max(0, Math.min(100, Math.round(runner.confidence || 0)));
  if (pct >= 85 || runner.is_banko) {
    return {
      pct,
      label: 'Çok Güçlü (Banko)',
      shortLabel: 'Çok Güçlü',
      badgeClass:
        'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]',
      barClass: 'bg-[#0B6B46] dark:bg-[#66E3AA]',
      pctBoxClass:
        'bg-[#D8F3E5] dark:bg-[#103828] text-[#084C31] dark:text-[#7EF2BD] border-[#0B6B46]/30 dark:border-[#66E3AA]/40',
    };
  }
  if (pct >= 70) {
    return {
      pct,
      label: 'İyi Şans (Plase)',
      shortLabel: 'İyi Şans',
      badgeClass:
        'bg-[#1D4ED8] dark:bg-[#7DB3FF] text-white dark:text-[#072047]',
      barClass: 'bg-[#1D4ED8] dark:bg-[#7DB3FF]',
      pctBoxClass:
        'bg-[#DBEAFE] dark:bg-[#152B4D] text-[#1E3A8A] dark:text-[#A9CCFF] border-[#1D4ED8]/30 dark:border-[#7DB3FF]/40',
    };
  }
  return {
    pct,
    label: 'Sürpriz Denemesi',
    shortLabel: 'Sürpriz',
    badgeClass:
      'bg-[#B45309] dark:bg-[#FBBF24] text-white dark:text-[#3B1E00]',
    barClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
    pctBoxClass:
      'bg-[#FEF3C7] dark:bg-[#3A280A] text-[#92400E] dark:text-[#FDE68A] border-[#D97706]/35 dark:border-[#FBBF24]/40',
  };
};

export const simplifyReason = (raw: string): string => {
  if (!raw) return 'Canlı TJK verilerine göre öne çıkan safkan.';
  const parts: string[] = [];

  if (/AGF/i.test(raw)) {
    const m = raw.match(/AGF[^0-9]*([0-9.,]+%?)/i);
    parts.push(m ? `Halkın favorisi (${m[1]})` : 'Halkın favorilerinden');
  }
  if (/\bHP\b|Handikap/i.test(raw)) {
    const m = raw.match(/HP[^0-9]*([0-9]+)/i);
    parts.push(m ? `Form puanı ${m[1]}` : 'Yüksek form puanı');
  }
  if (/Son\s*6|son yarış|form/i.test(raw)) {
    parts.push('Son yarışları dengeli');
  }
  if (/KGS/i.test(raw)) {
    parts.push('Yarış aralığı uygun');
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
  const [showAllRunners, setShowAllRunners] = useState<boolean>(false); const [showAllBets, setShowAllBets] = useState<boolean>(false);

  const isFinished = race.status === 'FINISHED';
  const isRunning = race.status === 'RUNNING';
  const banko = race.runners.find((r) => r.is_banko);

  const topPick = useMemoTopPick(race.runners);
  const winnerRunner =
    isFinished && race.actual_winner_no !== undefined
      ? race.runners.find((r) => r.horse_no === race.actual_winner_no)
      : undefined;

  const visibleRunners =
    showAllRunners || race.runners.length <= 2
      ? race.runners
      : race.runners.slice(0, 2); const coreBets = (race.bets || []).filter((b) => b.type === 'GANYAN' || b.type === 'İKİLİ'); const defaultBets = coreBets.length > 0 ? coreBets : (race.bets || []).slice(0, 2); const remainingBetsCount = Math.max(0, (race.bets?.length || 0) - defaultBets.length); const visibleBets = showAllBets ? race.bets || [] : defaultBets;

  const handleCopyBet = async (label: string) => {
    try {
      await navigator.clipboard.writeText(`${race.city} ${race.race_no}. Koşu — ${label}`);
      setCopiedBet(label);
      setTimeout(() => setCopiedBet(null), 1800);
    } catch {
      // Kopyalama desteklenmiyorsa yoksay
    }
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 55, 320)}ms` }}
      className={`m3-card-lift animate-m3-enter rounded-[28px] overflow-hidden border-2 ${
        isFinished
          ? 'bg-[#FFFFFF] dark:bg-[#161F1B] border-[#C9D8CF] dark:border-[#2C3C34] shadow-sm'
          : isRunning
            ? 'bg-[#FFFFFF] dark:bg-[#1A241E] border-[#D97706] dark:border-[#FBBF24] shadow-md'
            : 'bg-[#FFFFFF] dark:bg-[#18221E] border-[#CFDCD4] dark:border-[#2E4037] shadow-sm'
      }`}
    >
      {isFinished && race.success_rate && (
        <div
          className={`px-4 py-3.5 border-b-2 flex items-center justify-between gap-2 ${
            race.success_rate === 'HIT'
              ? 'bg-[#0B6B46] dark:bg-[#134D34] text-white border-[#085236] dark:border-[#66E3AA]/40'
              : race.success_rate === 'CLOSE'
                ? 'bg-[#B45309] dark:bg-[#52340A] text-white border-[#92400E] dark:border-[#FBBF24]/40'
                : 'bg-[#475569] dark:bg-[#2A3330] text-white border-[#334155] dark:border-[#475550]'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold text-sm">
            {race.success_rate === 'HIT' && <CheckCircle2 size={20} />}
            {race.success_rate === 'CLOSE' && <Star size={20} />}
            {race.success_rate === 'MISS' && <XCircle size={20} />}
            <span>
              {race.success_rate === 'HIT'
                ? 'TUTTU (1. GELDİ)'
                : race.success_rate === 'CLOSE'
                  ? "İLK 3'TE (PLASE)"
                  : 'TUTMADI'}
            </span>
          </div>
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-black/20">
            Sonuçlandı
          </span>
        </div>
      )}

      <div className="px-4 py-4 bg-[#F1F6F3] dark:bg-[#121A16] border-b-2 border-[#DCE7E0] dark:border-[#26362F] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-14 h-14 rounded-[20px] flex flex-col items-center justify-center font-extrabold leading-none shrink-0 border-2 ${
              isFinished
                ? 'bg-[#E2EBE5] dark:bg-[#24322B] text-[#284034] dark:text-[#B8D1C4] border-transparent'
                : isRunning
                  ? 'bg-[#FEF3C7] dark:bg-[#4A320A] text-[#92400E] dark:text-[#FDE68A] border-[#D97706]'
                  : 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-transparent'
            }`}
          >
            <span className="text-lg">{race.race_no}.</span>
            <span className="text-[10px] tracking-wider mt-0.5">KOŞU</span>
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#0D2118] dark:text-[#F2FBF6] truncate">
              {race.city}
            </h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#DCE9E1] dark:bg-[#22322B] text-xs font-mono font-extrabold text-[#153526] dark:text-[#D3EBDD]">
                <Clock size={12} />
                {race.time}
              </span>
              {isRunning && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#B45309] dark:text-[#FBBF24]">
                  Koşu Devam Ediyor
                </span>
              )}
              {!isFinished && !isRunning && banko && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-xs font-extrabold">
                  <Zap size={12} className="fill-current" />
                  Banko Var
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {!isFinished && topPick && (
        <div
          className={`px-4 py-3 border-b-2 flex items-center justify-between gap-2 ${
            topPick.is_banko
              ? 'bg-[#E2F5EB] dark:bg-[#123324] border-[#0B6B46]/30 dark:border-[#66E3AA]/35'
              : 'bg-[#EFF5FF] dark:bg-[#162742] border-[#1D4ED8]/25 dark:border-[#7DB3FF]/30'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider opacity-80">
              {topPick.is_banko ? 'BU KOŞUDA TEK ÖNERİ (BANKO)' : 'BU KOŞUDA ÖNCE BUNLARI YAZ'}
            </div>
            <div className="text-base font-black truncate mt-0.5">
              {topPick.is_banko
                ? `#${topPick.horse_no} ${topPick.horse_name}`
                : race.runners
                    .slice(0, 3)
                    .map((r) => `#${r.horse_no}`)
                    .join(' · ') + ` (${topPick.horse_name} önde)`}
            </div>
          </div>
          <span
            className={`shrink-0 px-3 py-1 rounded-full text-xs font-black ${
              topPick.is_banko
                ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]'
                : 'bg-[#1D4ED8] dark:bg-[#7DB3FF] text-white dark:text-[#072047]'
            }`}
          >
            {topPick.is_banko ? 'TEK' : 'ÇOKLU'}
          </span>
        </div>
      )}

      
      {isFinished && race.actual_winner_no !== undefined && (
        <div className="px-4 py-3.5 bg-[#FFFBEB] dark:bg-[#2A2210] border-b-2 border-[#FDE68A] dark:border-[#5C4514] space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#92400E] dark:text-[#FDE68A] uppercase tracking-wide">
            <Trophy size={15} />
            <span>Tahmin ve Resmi Sonuç Karşılaştırması</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 text-sm font-bold text-[#1A261F] dark:text-[#F4F8F5]">
            {topPick && (
              <div>
                <span className="opacity-70">Bizim 1. Tahmin: </span>
                <span>
                  #{topPick.horse_no} {topPick.horse_name}
                </span>
              </div>
            )}
            <div>
              <span className="opacity-70">Resmi Kazanan: </span>
              <span className="text-[#92400E] dark:text-[#FBBF24] font-extrabold">
                #{race.actual_winner_no} {winnerRunner ? winnerRunner.horse_name : ''}
              </span>
            </div>
            {race.result_summary && (
              <p className="text-xs font-semibold text-[#3C4F44] dark:text-[#C4D9CE] pt-0.5">
                {race.result_summary}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="divide-y-2 divide-[#E6EFEA] dark:divide-[#24342D]">
        {visibleRunners.map((runner, idx) => {
          const isWinner = isFinished && race.actual_winner_no === runner.horse_no;
          const strength = getStrengthMeta(runner);
          const plainReason = simplifyReason(runner.reason);

          return (
            <div
              key={`${runner.horse_no}-${idx}`}
              className={`p-4 ${
                isWinner
                  ? 'bg-[#FEF9E7] dark:bg-[#2A2412]'
                  : 'bg-[#FFFFFF] dark:bg-[#18221E]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black font-mono shrink-0 border-2 ${
                    isWinner
                      ? 'bg-[#F59E0B] text-[#2A1400] border-[#D97706]'
                      : runner.is_banko
                        ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-transparent'
                        : 'bg-[#EBF2EE] dark:bg-[#25352E] text-[#10261C] dark:text-[#F0F7F3] border-[#C5D6CC] dark:border-[#395046]'
                  }`}
                >
                  {runner.horse_no}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-lg font-extrabold text-[#0C1F17] dark:text-[#F3FBF7] leading-snug break-words">
                        {runner.horse_name}
                      </h4>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full ${strength.badgeClass}`}
                        >
                          {runner.is_banko ? (
                            <Zap size={12} className="fill-current" />
                          ) : runner.is_surprise ? (
                            <Flame size={12} />
                          ) : null}
                          {strength.label}
                        </span>
                        {isWinner && (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-[#2A1400]">
                            <Trophy size={12} />
                            1. Geldi
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`shrink-0 px-3 py-1.5 rounded-[16px] border-2 text-center ${strength.pctBoxClass}`}
                    >
                      <div className="text-lg font-black font-mono leading-none">
                        %{strength.pct}
                      </div>
                      <div className="text-[10px] font-extrabold uppercase mt-0.5 opacity-85">
                        Tahmin
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 h-2.5 w-full rounded-full bg-[#E1ECE5] dark:bg-[#273830] overflow-hidden">
                    <div
                      style={{
                        width: `${strength.pct}%`,
                        animationDelay: `${idx * 80 + 100}ms`,
                      }}
                      className={`h-full rounded-full animate-m3-bar ${strength.barClass}`}
                    />
                  </div>

                  <p className="text-sm font-semibold text-[#2A4236] dark:text-[#C5DBD0] mt-2 leading-relaxed">
                    {plainReason}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {race.runners.length > 2 && (
        <div className="px-4 py-3 bg-[#F4F8F5] dark:bg-[#131C18] border-t-2 border-[#E2ECE6] dark:border-[#24342D]">
          <button
            type="button"
            onClick={() => setShowAllRunners((v) => !v)}
            className="m3-pill-press w-full min-h-[48px] rounded-full bg-[#E3EFE8] dark:bg-[#22322B] text-[#0D2E20] dark:text-[#E5F4EC] text-sm font-extrabold flex items-center justify-center gap-2"
          >
            {showAllRunners ? (
              <>
                <ChevronUp size={18} />
                <span>Daha Az Göster</span>
              </>
            ) : (
              <>
                <ChevronDown size={18} />
                <span>Diğer {race.runners.length - 2} Atı Göster</span>
              </>
            )}
          </button>
        </div>
      )}

      {race.bets && race.bets.length > 0 && (
        <div className="px-4 py-4 bg-[#EEF5F1] dark:bg-[#121B17] border-t-2 border-[#DCE7E0] dark:border-[#24342D]">
          <h5 className="text-xs font-extrabold text-[#254A39] dark:text-[#A9C7B7] uppercase tracking-wider mb-2.5">
            Önerilen Bahisler (Kopyalamak İçin Dokunun)
          </h5>
          <div className="flex flex-wrap gap-2">
            {visibleBets.map((bet, i) => {
              const label = `${bet.type}: ${bet.combination}`;
              const isCopied = copiedBet === label;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleCopyBet(label)}
                  className={`m3-pill-press min-h-[48px] inline-flex items-center rounded-full overflow-hidden border-2 text-sm font-extrabold ${
                    isCopied
                      ? 'border-[#0B6B46] dark:border-[#66E3AA] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]'
                      : 'border-[#C6D8CE] dark:border-[#344A40] bg-[#FFFFFF] dark:bg-[#1D2B24] text-[#0E241A] dark:text-[#ECF7F1]'
                  }`}
                >
                  <span
                    className={`px-3 py-2 text-xs font-extrabold ${
                      isCopied
                        ? 'bg-black/15'
                        : 'bg-[#E5EFE9] dark:bg-[#283B32] text-[#1C4532] dark:text-[#BDE0CE]'
                    }`}
                  >
                    {bet.type}
                  </span>
                  <span className="px-3 py-2 font-mono font-extrabold flex items-center gap-1.5">
                    <span>{bet.combination}</span>
                    {isCopied ? <Check size={15} /> : <Copy size={15} className="opacity-60" />}
                  </span>
                </button>
              );
            })}
          </div>
          {remainingBetsCount > 0 && (
            <button type="button" onClick={() => setShowAllBets((v) => !v)} className="m3-pill-press mt-3 w-full min-h-[46px] rounded-full bg-[#E3EFE8] dark:bg-[#22322B] text-[#0D2E20] dark:text-[#E5F4EC] text-sm font-extrabold flex items-center justify-center gap-2">
              {showAllBets ? (<><ChevronUp size={18} /><span>Diğer Bahisleri Gizle</span></>) : (<><ChevronDown size={18} /><span>Diğer Bahis Seçeneklerini Göster (+{remainingBetsCount})</span></>) }
            </button>
          )}
        </div>
      )}
    </article>
  );
};

function useMemoTopPick(runners: Runner[]): Runner | undefined {
  if (!runners || runners.length === 0) return undefined;
  return [...runners].sort((a, b) => (b.confidence || 0) - (a.confidence || 0))[0];
}
