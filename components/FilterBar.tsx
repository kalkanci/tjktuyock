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
    <section
      aria-label="Hipodrom Filtresi"
      className="rounded-[28px] bg-[#FFFFFF] dark:bg-[#19221E] border-2 border-[#D4DFD8] dark:border-[#2C3D35] p-3.5 shadow-sm animate-m3-pop"
    >
      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2F4F40] dark:text-[#A9C7B7] px-1 mb-2.5">
        <MapPin size={15} className="text-[#0B6B46] dark:text-[#66E3AA]" />
        <span>Hipodrom Seçin</span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onCitySelect('TÜMÜ')}
          className={`m3-pill-press shrink-0 min-h-[50px] px-4 py-2.5 rounded-full text-sm font-extrabold flex items-center gap-2 border-2 ${
            selectedCity === 'TÜMÜ'
              ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA] shadow-md'
              : 'bg-[#F0F4F1] dark:bg-[#222F29] text-[#14261E] dark:text-[#E5F2EB] border-[#D4DFD8] dark:border-[#34483F]'
          }`}
        >
          <span>Tümü</span>
          {counts && (
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-mono font-extrabold ${
                selectedCity === 'TÜMÜ'
                  ? 'bg-black/20 dark:bg-[#052919]/20'
                  : 'bg-[#DCE8E0] dark:bg-[#31443B]'
              }`}
            >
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
              className={`m3-pill-press shrink-0 min-h-[50px] px-4 py-2.5 rounded-full text-sm font-extrabold flex items-center gap-2 border-2 ${
                isActive
                  ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA] shadow-md'
                  : 'bg-[#F0F4F1] dark:bg-[#222F29] text-[#14261E] dark:text-[#E5F2EB] border-[#D4DFD8] dark:border-[#34483F]'
              }`}
            >
              <span>{city}</span>
              {counts?.byCity[city] !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-mono font-extrabold ${
                    isActive
                      ? 'bg-black/20 dark:bg-[#052919]/20'
                      : 'bg-[#DCE8E0] dark:bg-[#31443B]'
                  }`}
                >
                  {counts.byCity[city]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
