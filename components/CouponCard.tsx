import React, { useState } from 'react';
import { Ticket, Copy, Check, Sparkles } from 'lucide-react';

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

  const active =
    options.find((o) => o.id === selectedType) || options[0];

  if (!active) return null;

  const combinationCount = active.legs.reduce(
    (acc, leg) => acc * (leg.length || 1),
    1
  );
  const totalCostFormatted = (combinationCount * active.unitPrice)
    .toFixed(2)
    .replace('.', ',');
  const unitPriceFormatted = active.unitPrice.toFixed(2).replace('.', ',');
  const allSingle = active.legs.every((leg) => leg.length === 1);

  const summarySentence = allSingle
    ? `${active.legs.length} Ayak Tekli ${active.fullName} — Toplam ${totalCostFormatted} TL`
    : `${active.legs.length} Ayaklı ${active.fullName} — Toplam ${totalCostFormatted} TL`;

  const handleCopyCoupon = async () => {
    const formatted = active.legs
      .map(
        (leg, idx) =>
          `${idx + 1}. Ayak (${active.legRaceNos[idx]}. Koşu): ${leg.join('-')}`
      )
      .join('\n');
    const text = `TJK AI Hazır Kupon (${city} · ${active.fullName})\n${formatted}\n${summarySentence} (${combinationCount} kombinasyon · Birim ${unitPriceFormatted} TL)`;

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
      aria-label="Günün Hazır Kuponu"
      className="m3-card-lift animate-m3-enter rounded-[30px] bg-[#E3F4EA] dark:bg-[#172821] border-2 border-[#0B6B46]/35 dark:border-[#66E3AA]/40 p-5 shadow-md space-y-4"
    >
      {/* Üst Başlık */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-xs font-extrabold tracking-wide mb-2">
          <Sparkles size={13} />
          <span>GÜNÜN HAZIR KUPONU</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#0B2318] dark:text-[#F2FBF6] flex items-center gap-2 leading-tight">
          <Ticket
            className="text-[#0B6B46] dark:text-[#66E3AA] shrink-0"
            size={22}
          />
          <span className="truncate">
            {city} · {active.fullName}
          </span>
        </h2>
        <p className="text-sm font-bold text-[#1B4A35] dark:text-[#BCE6D1] mt-1.5">
          {summarySentence}
        </p>
      </div>

      {/* Kupon Türü Seçici (6'lı, 5'li, 4'lü, 3'lü, 2'li Çifte, 7'li Plase) */}
      <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E4735] dark:text-[#A9CEBC]">Kupon Türünü Seçin</div>
        <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => {
          const isSelected = opt.id === active.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectType(opt.id)}
              className={`m3-pill-press min-h-[48px] px-2.5 py-2 rounded-[18px] text-xs font-extrabold border-2 transition-colors ${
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

      {/* Ayaklar Izgarası */}
      <div
        className={`grid gap-2.5 ${
          active.legs.length === 2
            ? 'grid-cols-2'
            : active.legs.length === 4
              ? 'grid-cols-2'
              : 'grid-cols-3'
        }`}
      >
        {active.legs.map((leg, index) => {
          const isBankoLeg = leg.length === 1;
          const raceNo = active.legRaceNos[index];
          return (
            <div
              key={`${active.id}-${index}`}
              style={{ animationDelay: `${index * 45}ms` }}
              className="animate-m3-pop flex flex-col items-center"
            >
              <div className="text-xs font-extrabold text-[#1E4735] dark:text-[#A9CEBC] mb-1 text-center">
                {index + 1}. AYAK
                {raceNo ? (
                  <span className="block text-[10px] font-bold opacity-80">
                    ({raceNo}. Koşu)
                  </span>
                ) : null}
              </div>
              <div
                className={`w-full py-3 px-2 rounded-[22px] flex flex-col items-center justify-center gap-1 min-h-[92px] border-2 ${
                  isBankoLeg
                    ? 'bg-[#FFFFFF] dark:bg-[#0F2019] border-[#0B6B46] dark:border-[#66E3AA]'
                    : 'bg-[#F5FBF7] dark:bg-[#1E3229] border-[#B6D4C4] dark:border-[#344F43]'
                }`}
              >
                {leg.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {leg.map((horseNo) => (
                      <span
                        key={horseNo}
                        className={`font-mono font-extrabold leading-none ${
                          isBankoLeg
                            ? 'text-[#0B6B46] dark:text-[#66E3AA] text-2xl'
                            : 'text-[#0D2118] dark:text-[#F0F7F3] text-lg'
                        }`}
                      >
                        {horseNo}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm font-bold opacity-50">-</span>
                )}
                {isBankoLeg && (
                  <span className="mt-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]">
                    TEK
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Alt Bilgi ve Tam Genişlikte Büyük Kopyala Butonu */}
      <div className="pt-3 border-t-2 border-dashed border-[#0B6B46]/20 dark:border-[#66E3AA]/25 space-y-3">
        <p className="text-xs font-bold text-[#214B38] dark:text-[#B3D6C5] text-center">
          {combinationCount} kombinasyon · Birim {unitPriceFormatted} TL · {active.hint}
        </p>

        <button
          type="button"
          onClick={handleCopyCoupon}
          className={`m3-pill-press w-full min-h-[56px] px-5 py-3.5 rounded-full text-base font-extrabold flex items-center justify-center gap-2.5 shadow-md ${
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
