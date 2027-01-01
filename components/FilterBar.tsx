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
      className="theme-card p-3.5 shadow-sm animate-m3-pop"
    >
      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider theme-muted px-1 mb-2.5">
        <MapPin size={15} />
        <span>Şehir / Hipodrom Seçin</span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onCitySelect('TÜMÜ')}
          className={`m3-pill-press shrink-0 min-h-[48px] px-4 py-2 text-sm font-extrabold flex items-center gap-2 border-2 ${
            selectedCity === 'TÜMÜ'
              ? 'theme-accent border-transparent shadow-sm rounded-full'
              : 'theme-soft border-transparent'
          }`}
        >
          <span>Tümü</span>
          {counts && (
            <span className="px-2 py-0.5 rounded-full text-xs font-mono font-extrabold bg-black/15">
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
              className={`m3-pill-press shrink-0 min-h-[48px] px-4 py-2 text-sm font-extrabold flex items-center gap-2 border-2 ${
                isActive
                  ? 'theme-accent border-transparent shadow-sm rounded-full'
                  : 'theme-soft border-transparent'
              }`}
            >
              <span>{city}</span>
              {counts?.byCity[city] !== undefined && (
                <span className="px-2 py-0.5 rounded-full text-xs font-mono font-extrabold bg-black/15">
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
