import React, { useState } from 'react';
import { Ticket, Copy, Check } from 'lucide-react';

export type CouponTypeId =
  | 'ALTILI'
  | 'BESLI'
  | 'DORTLU'
  | 'UCLU'
  | 'CIFTE'
  | 'YEDILI_PLASE';

export interface CouponOption {
  id: CouponTypeId;
  shortLabel: string;
  fullName: string;
  legs: number[][];
  legRaceNos: number[];
  unitPrice: number;
  hint: string;
}

interface CouponCardProps {
  city: string;
  options: CouponOption[];
  selectedType: CouponTypeId;
  onSelectType: (id: CouponTypeId) => void;
}

export const CouponCard: React.FC<CouponCardProps> = ({
  city,
  options,
  selectedType,
  onSelectType,
}) => {
  const [copied, setCopied] = useState(false);

  const active = options.find((o) => o.id === selectedType) || options[0];
  if (!active) return null;

  const combinationCount = active.legs.reduce(
    (acc, leg) => acc * (leg.length || 1),
    1
  );
  const totalCostFormatted = (combinationCount * active.unitPrice)
    .toFixed(2)
    .replace('.', ',');
  const unitPriceFormatted = active.unitPrice.toFixed(2).replace('.', ',');

  const handleCopyCoupon = async () => {
    const formatted = active.legs
      .map(
        (leg, idx) =>
          `${idx + 1}. Ayak (${active.legRaceNos[idx]}. Koşu): ${leg.join('-')}`
      )
      .join('\n');
    const text = `TJK AI Hazır Kupon (${city} · ${active.fullName})\n${formatted}\nToplam: ${totalCostFormatted} TL (${combinationCount} kombinasyon)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Kopyalama izin verilmezse yoksay
    }
  };

  return (
    <section
      aria-label="Tek Bakışta Oynanacak Kupon"
      className="m3-card-lift animate-m3-enter theme-coupon p-4 shadow-md space-y-3.5"
    >
      {/* Üst Başlık ve Tutar */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-black uppercase tracking-wider opacity-80">
            TEK BAKIŞTA NE OYNANMALI?
          </div>
          <h2 className="text-xl font-black theme-heading flex items-center gap-2 mt-0.5 leading-tight">
            <Ticket className="shrink-0" size={22} />
            <span className="truncate">
              {city} · {active.fullName}
            </span>
          </h2>
        </div>

        <div className="shrink-0 rounded-[16px] bg-white/95 dark:bg-black/35 text-[#111A16] dark:text-[#F2FBF6] border-2 border-current/20 px-3 py-1.5 text-right">
          <div className="text-lg font-black font-mono leading-none">
            {totalCostFormatted} TL
          </div>
          <div className="text-[11px] font-bold opacity-80 mt-0.5">
            {combinationCount} Komb.
          </div>
        </div>
      </div>

      {/* Kupon Türü Seçici */}
      <div>
        <div className="text-xs font-extrabold opacity-80 mb-1.5">
          Kupon Türünü Seçin:
        </div>
        <div className="grid grid-cols-3 gap-2">
          {options.map((opt) => {
            const isSelected = opt.id === active.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectType(opt.id)}
                className={`m3-pill-press min-h-[48px] px-2 py-2 rounded-[16px] text-sm font-extrabold border-2 ${
                  isSelected
                    ? 'theme-accent border-transparent shadow-sm'
                    : 'bg-white/90 dark:bg-white/10 text-[#111A16] dark:text-[#F2FBF6] border-black/15 dark:border-white/20'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tek Bakışta Ayak Listesi (Satır Satır, Çok Net) */}
      <div className="space-y-2">
        {active.legs.map((leg, index) => {
          const isBankoLeg = leg.length === 1;
          const raceNo = active.legRaceNos[index];
          return (
            <div
              key={`${active.id}-${index}`}
              className={`rounded-[20px] px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                isBankoLeg
                  ? 'bg-white dark:bg-[#0D2119] text-[#111A16] dark:text-[#F2FBF6] border-2 border-[var(--banko-bg)]'
                  : 'bg-white/90 dark:bg-white/10 text-[#111A16] dark:text-[#F2FBF6] border border-black/15 dark:border-white/15'
              }`}
            >
              <div className="min-w-0">
                <span className="text-sm font-black">
                  {index + 1}. Ayak
                </span>
                {raceNo ? (
                  <span className="ml-1.5 text-xs font-bold opacity-75">
                    ({raceNo}. Koşu)
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono font-black tracking-wide swiss-big-num ${
                    isBankoLeg ? 'text-xl' : 'text-lg'
                  }`}
                >
                  {leg.join(' - ')}
                </span>
                {isBankoLeg && (
                  <span className="theme-banko px-2.5 py-1 rounded-full text-xs font-black">
                    TEK
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Alt Bilgi ve Tam Genişlikte Büyük Kopyala Butonu */}
      <div className="pt-2 space-y-2.5">
        <p className="text-xs font-bold opacity-80 text-center">
          Birim {unitPriceFormatted} TL · {active.hint}
        </p>

        <button
          type="button"
          onClick={handleCopyCoupon}
          className="m3-pill-press theme-accent w-full min-h-[56px] px-5 py-3.5 rounded-full text-base font-black flex items-center justify-center gap-2.5 shadow-md"
        >
          {copied ? <Check size={20} /> : <Copy size={20} />}
          <span>{copied ? 'Kupon Kopyalandı!' : 'Kuponu Kopyala'}</span>
        </button>
      </div>
    </section>
  );
};
