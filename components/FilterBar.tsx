import React from 'react';
import { MapPin } from 'lucide-react';

interface FilterBarProps {
  cities: string[];
  selectedCity: string;
  onCitySelect: (city: string) => void;
  counts?: {
    total: number;
    byCity: Record<string, number>;
  };
}

export const FilterBar: React.FC<FilterBarProps> = ({
  cities,
  selectedCity,
  onCitySelect,
  counts,
}) => {
  return (
    <div className="sticky top-16 z-30 px-3 py-2.5 animate-m3-pop">
      <div className="rounded-[24px] bg-white/88 dark:bg-[#14201B]/88 backdrop-blur-2xl border border-emerald-950/10 dark:border-emerald-200/10 shadow-[0_10px_30px_rgba(0,0,0,0.12)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] px-2.5 py-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0">
            <MapPin size={13} />
          </div>
          <button
            type="button"
            onClick={() => onCitySelect('TÜMÜ')}
            className={`m3-pill-press whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border ${
              selectedCity === 'TÜMÜ'
                ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] border-transparent shadow-[0_6px_18px_rgba(16,185,129,0.38)]'
                : 'bg-emerald-950/5 dark:bg-[#1E2E27] text-emerald-950/75 dark:text-[#B9CFC3] border-emerald-950/10 dark:border-emerald-200/10'
            }`}
          >
            <span>Tümü</span>
            {counts && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${selectedCity === 'TÜMÜ' ? 'bg-black/15 dark:bg-[#003824]/20' : 'bg-emerald-950/10 dark:bg-white/10'}`}>
                {counts.total}
              </span>
            )}
          </button>
          {cities.map((city) => {
            const isActive = selectedCity === city;
            return (
              <button
                key={city}
                type="button"
                onClick={() => onCitySelect(city)}
                className={`m3-pill-press whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] border-transparent shadow-[0_6px_18px_rgba(16,185,129,0.38)]'
                    : 'bg-emerald-950/5 dark:bg-[#1E2E27] text-emerald-950/75 dark:text-[#B9CFC3] border-emerald-950/10 dark:border-emerald-200/10'
                }`}
              >
                <span>{city}</span>
                {counts?.byCity[city] !== undefined && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${isActive ? 'bg-black/15 dark:bg-[#003824]/20' : 'bg-emerald-950/10 dark:bg-white/10'}`}>
                    {counts.byCity[city]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
