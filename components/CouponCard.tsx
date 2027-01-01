import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export interface CouponOption {
  id: string;
  label: string;
  shortLabel: string;
  unitPrice: number;
  legs: {
    legNo: number;
    raceNo: number;
    horses: number[];
    topHorseName?: string;
    isBanko: boolean;
  }[];
}

interface CouponCardProps {
  city: string;
  options: CouponOption[];
  selectedOptionId: string;
  onSelectOption: (id: string) => void;
}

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

  const heroLeg = active.legs.find((l) => l.isBanko) || active.legs[0];
  const heroHorseNo = heroLeg.horses[0];

  const handleCopyCoupon = async () => {
    const formatted = active.legs
      .map(
        (leg) =>
          `${leg.legNo}. Ayak (${leg.raceNo}. Koşu): ${leg.horses.join('-')}${
            leg.isBanko ? ' TEK' : ''
          }`
      )
      .join('\n');
    const text = `TJK AI · ${city} ${active.label}\n${formatted}\nToplam: ${totalCostFormatted} TL (${combinationCount} kombinasyon)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Kopyalama desteklenmiyorsa yoksay
    }
  };

  return (
    <section
      aria-label="Hazır Kupon"
      className="glass-card-elevated animate-enter rounded-[24px] p-6 space-y-6"
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="type-meta font-semibold uppercase tracking-widest text-accent">
            {city} · {active.label}
          </span>
          <span className="type-meta font-mono font-semibold text-muted">
            {totalCostFormatted} TL
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-4 min-w-0">
            <span className="type-hero font-extrabold font-mono text-primary shrink-0">
              #{heroHorseNo}
            </span>
            <div className="min-w-0">
              <div className="type-title font-bold text-primary truncate">
                {heroLeg.topHorseName || `${heroLeg.raceNo}. Koşu`}
              </div>
              <div className="type-meta font-medium text-muted">
                {heroLeg.isBanko
                  ? `${heroLeg.legNo}. Ayak · ${heroLeg.raceNo}. Koşu · Banko Tek`
                  : `${heroLeg.legNo}. Ayak · ${heroLeg.raceNo}. Koşu · Öne Çıkan`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {options.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {options.map((opt) => {
            const isSelected = opt.id === active.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectOption(opt.id)}
                className={`shrink-0 h-10 px-4 rounded-full type-meta font-semibold ${
                  isSelected ? 'glass-pill-active' : 'glass-pill'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        {active.legs.map((leg) => (
          <div
            key={leg.legNo}
            className="flex items-center justify-between gap-4 px-4 py-2 min-h-[48px] rounded-[16px]"
            style={{
              background: leg.isBanko ? 'var(--accent-bg)' : 'var(--glass-inset)',
              border: `1px solid ${
                leg.isBanko ? 'var(--accent-border)' : 'var(--glass-border)'
              }`,
            }}
          >
            <div className="flex items-center gap-2 shrink-0">
              <span className="type-meta font-bold text-muted font-mono">
                {leg.legNo}. AYAK
              </span>
              <span className="type-meta font-normal text-subtle">
                {leg.raceNo}. Koşu
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-end">
              {leg.horses.map((horseNo) => (
                <span
                  key={horseNo}
                  className={`font-mono font-extrabold ${
                    leg.isBanko
                      ? 'type-title text-accent'
                      : 'type-body text-primary'
                  }`}
                >
                  {horseNo}
                </span>
              ))}
              {leg.isBanko && (
                <span className="type-meta font-bold text-accent uppercase tracking-wider">
                  TEK
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between type-meta font-medium text-muted">
          <span>{combinationCount} kombinasyon</span>
          <span>Birim {active.unitPrice.toFixed(2).replace('.', ',')} TL</span>
        </div>

        <button
          type="button"
          onClick={handleCopyCoupon}
          className="glass-cta w-full h-12 px-4 rounded-[16px] type-body font-bold flex items-center justify-center gap-2"
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}
          <span>{copied ? 'Kupon Kopyalandı' : 'Kuponu Kopyala'}</span>
        </button>
      </div>
    </section>
  );
};
