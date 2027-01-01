import React from 'react';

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
    <nav
      aria-label="Hipodrom Seçimi"
      className="flex items-center gap-2 overflow-x-auto no-scrollbar"
    >
      <button
        type="button"
        onClick={() => onCitySelect('TÜMÜ')}
        className={`shrink-0 h-12 px-4 rounded-full type-body font-semibold flex items-center gap-2 ${
          selectedCity === 'TÜMÜ' ? 'glass-pill-active' : 'glass-pill'
        }`}
      >
        <span>Tümü</span>
        {counts && (
          <span className="type-meta font-mono font-bold opacity-75">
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
            className={`shrink-0 h-12 px-4 rounded-full type-body font-semibold flex items-center gap-2 ${
              isActive ? 'glass-pill-active' : 'glass-pill'
            }`}
          >
            <span>{city}</span>
            {counts?.byCity[city] !== undefined && (
              <span className="type-meta font-mono font-bold opacity-75">
                {counts.byCity[city]}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
