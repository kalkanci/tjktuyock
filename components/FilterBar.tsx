import React from 'react';
import { FilterType } from '../types';
import { MapPin, Sparkles, Zap, Flame } from 'lucide-react';

interface FilterBarProps {
  cities: string[];
  selectedCity: string;
  onCitySelect: (city: string) => void;
  selectedType: FilterType;
  onTypeSelect: (type: FilterType) => void;
  counts?: {
    total: number;
    banko: number;
    surprise: number;
    byCity: Record<string, number>;
  };
}

export const FilterBar: React.FC<FilterBarProps> = ({
  cities, selectedCity, onCitySelect, selectedType, onTypeSelect, counts,
}) => {
  return (
    <div className="sticky top-[72px] z-30 px-4 sm:px-6 py-3 animate-m3-pop">
      <div className="max-w-6xl mx-auto rounded-[28px] bg-white/85 dark:bg-[#14201B]/85 backdrop-blur-2xl border border-emerald-950/10 dark:border-emerald-200/10 shadow-[0_12px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.45)] p-3 sm:p-4 space-y-3 transition-all duration-500">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-900/50 dark:text-emerald-200/50 pl-2 pr-1 shrink-0">
            <MapPin size={13} />
            Hipodrom
          </div>
          <button
            type="button"
            onClick={() => onCitySelect('TÜMÜ')}
            className={`m3-pill-press whitespace-nowrap px-4 py-2 rounded-full text-xs font-extrabold tracking-wide flex items-center gap-2 border ${
              selectedCity === 'TÜMÜ'
                ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] border-transparent shadow-[0_8px_24px_rgba(16,185,129,0.38)] scale-[1.03]'
                : 'bg-emerald-950/5 dark:bg-[#1E2E27] text-emerald-950/75 dark:text-[#B9CFC3] border-emerald-950/10 dark:border-emerald-200/10 hover:bg-emerald-500/15'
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
                className={`m3-pill-press whitespace-nowrap px-4 py-2 rounded-full text-xs font-extrabold tracking-wide flex items-center gap-2 border ${
                  isActive
                    ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] border-transparent shadow-[0_8px_24px_rgba(16,185,129,0.38)] scale-[1.03]'
                    : 'bg-emerald-950/5 dark:bg-[#1E2E27] text-emerald-950/75 dark:text-[#B9CFC3] border-emerald-950/10 dark:border-emerald-200/10 hover:bg-emerald-500/15'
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
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/10 dark:border-emerald-200/10">
          <div className="inline-flex p-1 rounded-full bg-emerald-950/5 dark:bg-[#0E1713] border border-emerald-950/10 dark:border-emerald-200/10 gap-1">
            <button
              type="button"
              onClick={() => onTypeSelect('TÜMÜ')}
              className={`m3-pill-press px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${selectedType === 'TÜMÜ' ? 'bg-emerald-950 dark:bg-[#E2EFE8] text-white dark:text-[#0B1310] shadow-md' : 'text-emerald-950/65 dark:text-[#96B0A2] hover:text-emerald-950 dark:hover:text-white'}`}
            >
              <Sparkles size={13} />
              Hepsi
            </button>
            <button
              type="button"
              onClick={() => onTypeSelect('BANKO')}
              className={`m3-pill-press px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${selectedType === 'BANKO' ? 'bg-emerald-500 text-[#003824] shadow-[0_6px_20px_rgba(16,185,129,0.4)]' : 'text-emerald-950/65 dark:text-[#96B0A2] hover:text-emerald-600 dark:hover:text-emerald-300'}`}
            >
              <Zap size={13} />
              Bankolar
              {counts && <span className="text-[10px] font-mono opacity-80">({counts.banko})</span>}
            </button>
            <button
              type="button"
              onClick={() => onTypeSelect('SÜRPRİZ')}
              className={`m3-pill-press px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${selectedType === 'SÜRPRİZ' ? 'bg-amber-400 text-[#3B2500] shadow-[0_6px_20px_rgba(251,191,36,0.4)]' : 'text-emerald-950/65 dark:text-[#96B0A2] hover:text-amber-600 dark:hover:text-amber-300'}`}
            >
              <Flame size={13} />
              Sürprizler
              {counts && <span className="text-[10px] font-mono opacity-80">({counts.surprise})</span>}
            </button>
          </div>
          <span className="text-[11px] font-medium text-emerald-900/55 dark:text-[#8CA89A] px-2">
            Aktif filtre: <strong className="text-emerald-700 dark:text-emerald-300">{selectedCity === 'TÜMÜ' ? 'Tüm Hipodromlar' : selectedCity}</strong> · {selectedType}
          </span>
        </div>
      </div>
    </div>
  );
};
