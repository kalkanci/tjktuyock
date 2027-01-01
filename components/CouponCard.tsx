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
      className="m3-card-lift animate-m3-enter rounded-[30px] bg-[#E3F4EA] dark:bg-[#172821] border-2 border-[#0B6B46] dark:border-[#66E3AA] p-4 shadow-md space-y-3.5"
    >
      {/* Üst Başlık ve Tutar */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-black uppercase tracking-wider text-[#0B6B46] dark:text-[#66E3AA]">
            TEK BAKIŞTA NE OYNANMALI?
          </div>
          <h2 className="text-xl font-black text-[#0B2318] dark:text-[#F2FBF6] flex items-center gap-2 mt-0.5 leading-tight">
            <Ticket className="text-[#0B6B46] dark:text-[#66E3AA] shrink-0" size={22} />
            <span className="truncate">
              {city} · {active.fullName}
            </span>
          </h2>
        </div>

        <div className="shrink-0 rounded-[18px] bg-[#FFFFFF] dark:bg-[#0E1E17] border-2 border-[#0B6B46]/30 dark:border-[#66E3AA]/40 px-3 py-1.5 text-right">
          <div className="text-lg font-black font-mono text-[#0B6B46] dark:text-[#66E3AA] leading-none">
            {totalCostFormatted} TL
          </div>
          <div className="text-[11px] font-bold text-[#25523D] dark:text-[#A9CEBC] mt-0.5">
            {combinationCount} Komb.
          </div>
        </div>
      </div>

      {/* Kupon Türü Seçici */}
      <div>
        <div className="text-xs font-extrabold text-[#1E4735] dark:text-[#A9CEBC] mb-1.5">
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
                    ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA] shadow-sm'
                    : 'bg-[#FFFFFF] dark:bg-[#102019] text-[#112A1F] dark:text-[#DDF1E6] border-[#B6D4C4] dark:border-[#2F4A3E]'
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
              className={`rounded-[20px] px-3.5 py-2.5 border-2 flex items-center justify-between gap-2 ${
                isBankoLeg
                  ? 'bg-[#FFFFFF] dark:bg-[#0D2119] border-[#0B6B46] dark:border-[#66E3AA]'
                  : 'bg-[#F7FCF9] dark:bg-[#1D3027] border-[#C2DCD0] dark:border-[#324D40]'
              }`}
            >
              <div className="min-w-0">
                <span className="text-sm font-black text-[#0B2318] dark:text-[#F2FBF6]">
                  {index + 1}. Ayak
                </span>
                {raceNo ? (
                  <span className="ml-1.5 text-xs font-bold text-[#2F5946] dark:text-[#A8CBB9]">
                    ({raceNo}. Koşu)
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono font-black tracking-wide ${
                    isBankoLeg
                      ? 'text-xl text-[#0B6B46] dark:text-[#66E3AA]'
                      : 'text-lg text-[#0D2118] dark:text-[#F2FBF6]'
                  }`}
                >
                  {leg.join(' - ')}
                </span>
                {isBankoLeg && (
                  <span className="px-2.5 py-1 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-xs font-black">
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
        <p className="text-xs font-bold text-[#214B38] dark:text-[#B3D6C5] text-center">
          Birim {unitPriceFormatted} TL · {active.hint}
        </p>

        <button
          type="button"
          onClick={handleCopyCoupon}
          className={`m3-pill-press w-full min-h-[56px] px-5 py-3.5 rounded-full text-base font-black flex items-center justify-center gap-2.5 shadow-md ${
            copied
              ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]'
              : 'bg-[#10261C] dark:bg-[#E7F5EE] text-white dark:text-[#082418]'
          }`}
        >
          {copied ? <Check size={20} /> : <Copy size={20} />}
          <span>{copied ? 'Kupon Kopyalandı!' : 'Kuponu Kopyala'}</span>
        </button>
      </div>
    </section>
  );
};
