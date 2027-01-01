import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export type LegStatus = 'HIT' | 'MISS' | 'RUNNING' | 'PENDING';
export type CouponVerdict = 'WON' | 'ALIVE' | 'LOST' | 'OPEN';

export interface CouponLeg {
  legNo: number;
  raceNo: number;
  time: string;
  horses: number[];
  topHorseName?: string;
  isBanko: boolean;
  status: LegStatus;
  actualWinnerNo?: number;
}

export interface CouponOption {
  id: string;
  label: string;
  shortLabel: string;
  unitPrice: number;
  legs: CouponLeg[];
  verdict: CouponVerdict;
  hitLegs: number;
  finishedLegs: number;
  playable: boolean;
}

interface CouponCardProps {
  city: string;
  options: CouponOption[];
  selectedOptionId: string;
  onSelectOption: (id: string) => void;
}

const getVerdictStyle = (verdict: CouponVerdict) => {
  if (verdict === 'WON') {
    return {
      text: 'KUPON TUTTU',
      color: '#34D399',
      bg: 'rgba(16, 185, 129, 0.18)',
      border: 'rgba(52, 211, 153, 0.5)',
    };
  }
  if (verdict === 'ALIVE') {
    return {
      text: 'TUTMAYA DEVAM EDİYOR',
      color: '#FBBF24',
      bg: 'rgba(245, 158, 11, 0.18)',
      border: 'rgba(251, 191, 36, 0.5)',
    };
  }
  if (verdict === 'LOST') {
    return {
      text: 'KUPON YATTI',
      color: '#F87171',
      bg: 'rgba(239, 68, 68, 0.16)',
      border: 'rgba(248, 113, 113, 0.45)',
    };
  }
  return {
    text: 'OYNAMAYA HAZIR',
    color: 'var(--accent)',
    bg: 'var(--accent-bg)',
    border: 'var(--accent-border)',
  };
};

export const CouponCard: React.FC<CouponCardProps> = ({
  city,
  options,
  selectedOptionId,
  onSelectOption,
}) => {
  const [copied, setCopied] = useState(false);

  const active = options.find((o) => o.id === selectedOptionId) || options[0];
  if (!active || active.legs.length === 0) return null;

  const combinationCount = active.legs.reduce(
    (acc, leg) => acc * (leg.horses.length || 1),
    1
  );
  const totalCostFormatted = (combinationCount * active.unitPrice)
    .toFixed(2)
    .replace('.', ',');

  const verdictStyle = getVerdictStyle(active.verdict);
  const firstRaceNo = active.legs[0].raceNo;
  const lastRaceNo = active.legs[active.legs.length - 1].raceNo;
  const firstTime = active.legs[0].time;

  const nextPlayable =
    active.verdict === 'LOST'
      ? options.find((o) => o.playable && o.id !== active.id)
      : undefined;

  const handleCopyCoupon = async () => {
    const formatted = active.legs
      .map(
        (leg) =>
          `${leg.legNo}. Ayak (${leg.raceNo}. Koşu): ${leg.horses.join('-')}${
            leg.isBanko ? ' TEK' : ''
          }`
      )
      .join('\n');
    const text = `TJK AI · ${city} ${active.label}\n${formatted}\nTutar: ${totalCostFormatted} TL (${combinationCount} kombinasyon)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <section
      aria-label="Hazır Kupon"
      className="glass-card-elevated animate-enter rounded-[16px] p-4 space-y-4"
    >
      {/* 1. Oyun Seçimi (Her oyunda Tuttu/Açık/Yattı noktası) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {options.map((opt) => {
          const isSelected = opt.id === active.id;
          const dotColor =
            opt.verdict === 'WON'
              ? '#34D399'
              : opt.verdict === 'LOST'
                ? '#F87171'
                : opt.verdict === 'ALIVE'
                  ? '#FBBF24'
                  : 'var(--accent)';
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectOption(opt.id)}
              className={`shrink-0 h-8 px-3 rounded-full type-meta font-semibold flex items-center gap-2 ${
                isSelected ? 'glass-pill-active' : 'glass-pill'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: dotColor }}
              />
              <span>{opt.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* 2. Tek Bakışta Durum ve Nasıl Oynanır Özeti */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="type-title font-extrabold text-primary truncate">
            {city} {active.label}
          </div>
          <div className="type-meta font-medium text-muted">
            {firstRaceNo}-{lastRaceNo}. Koşular · İlk ayak {firstTime} · Tutar{' '}
            <span className="font-mono font-bold text-primary">
              {totalCostFormatted} TL
            </span>
          </div>
        </div>
        <span
          className="shrink-0 px-2 py-1 rounded-[8px] type-meta font-bold"
          style={{
            color: verdictStyle.color,
            background: verdictStyle.bg,
            border: `1px solid ${verdictStyle.border}`,
          }}
        >
          {active.finishedLegs > 0
            ? `${active.hitLegs}/${active.legs.length} Tuttu`
            : verdictStyle.text}
        </span>
      </div>

      {/* 3. Net Oynama Talimatı veya Alternatif Açık Kupon */}
      <div
        className="px-3 py-2 rounded-[12px] flex items-center justify-between gap-2"
        style={{
          background: verdictStyle.bg,
          border: `1px solid ${verdictStyle.border}`,
        }}
      >
        <span className="type-meta font-semibold" style={{ color: verdictStyle.color }}>
          {active.verdict === 'WON'
            ? `Tebrikler, ${active.label} tüm ayakları tutturdu.`
            : active.verdict === 'LOST'
              ? `${active.label} yattı (${active.hitLegs}/${active.finishedLegs} ayak tuttu).`
              : active.verdict === 'ALIVE'
                ? `${active.hitLegs} ayak tuttu, kalan ayaklar bekleniyor.`
                : `Bayide ${active.label} seçip aşağıdaki numaraları sırayla işaretle.`}
        </span>
        {nextPlayable && (
          <button
            type="button"
            onClick={() => onSelectOption(nextPlayable.id)}
            className="shrink-0 px-2 py-1 rounded-[8px] type-meta font-bold glass-cta"
          >
            {nextPlayable.shortLabel} Açık
          </button>
        )}
      </div>

      {/* 4. Kompakt Kupon Fişi Satırları (Tümü tek ekrana sığar) */}
      <div className="divide-y divide-white/10 rounded-[12px] overflow-hidden" style={{ background: 'var(--glass-inset)', border: '1px solid var(--glass-border)' }}>
        {active.legs.map((leg) => {
          const statusColor =
            leg.status === 'HIT'
              ? '#34D399'
              : leg.status === 'MISS'
                ? '#F87171'
                : leg.status === 'RUNNING'
                  ? '#FBBF24'
                  : 'var(--app-text-subtle)';

          const statusLabel =
            leg.status === 'HIT'
              ? `Tuttu (#${leg.actualWinnerNo})`
              : leg.status === 'MISS'
                ? `Yattı (#${leg.actualWinnerNo})`
                : leg.status === 'RUNNING'
                  ? 'Canlı'
                  : leg.time;

          return (
            <div
              key={leg.legNo}
              className="flex items-center justify-between gap-2 px-3 py-2"
              style={{
                background: leg.isBanko ? 'var(--accent-bg)' : 'transparent',
              }}
            >
              <div className="flex items-center gap-2 shrink-0">
                <span className="type-meta font-mono font-bold text-muted w-12">
                  {leg.legNo}. Ayak
                </span>
                <span className="type-meta font-normal text-subtle">
                  {leg.raceNo}.K
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-center">
                <span
                  className={`font-mono font-extrabold ${
                    leg.isBanko ? 'type-body text-accent' : 'type-body text-primary'
                  }`}
                >
                  {leg.horses.join(' - ')}
                </span>
                {leg.isBanko && (
                  <span className="type-meta font-bold text-accent">TEK</span>
                )}
              </div>

              <span
                className="type-meta font-mono font-bold shrink-0 text-right"
                style={{ color: statusColor }}
              >
                {statusLabel}
              </span>
            </div>
          );
        })}
      </div>

      {/* 5. Tek Kompakt Kopyala Butonu */}
      <button
        type="button"
        onClick={handleCopyCoupon}
        className="glass-cta w-full h-11 px-4 rounded-[12px] type-body font-bold flex items-center justify-center gap-2"
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        <span>{copied ? 'Kupon Kopyalandı' : `${active.label} Kuponunu Kopyala`}</span>
      </button>
    </section>
  );
};
