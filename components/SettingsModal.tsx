import React from 'react';
import { X, Check, Type, Sun, Moon, HelpCircle, Palette } from 'lucide-react';

export type DesignStyleId = 'paper' | 'swiss' | 'club';

interface SettingsModalProps {
  designStyle: DesignStyleId;
  onSelectStyle: (style: DesignStyleId) => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenGuide: () => void;
  onClose: () => void;
}

const STYLE_OPTIONS: {
  id: DesignStyleId;
  name: string;
  desc: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'paper',
    name: '1. Klasik Kağıt Bülten',
    desc: 'Alışıldık gazete ve bayi kuponu sıcaklığı, keskin net yazılar.',
    swatches: ['#FAF6EE', '#0F5132', '#9B1C1C'],
  },
  {
    id: 'swiss',
    name: '2. İsviçre Dev Rakam',
    desc: 'Siyah-beyaz en yüksek kontrast ve gözlüksüz okunan dev rakamlar.',
    swatches: ['#FFFFFF', '#111111', '#00875A'],
  },
  {
    id: 'club',
    name: '3. Krem & Gece Laciverti',
    desc: 'Sakin, ferah ve prestijli lacivert-altın görünüm.',
    swatches: ['#F5F1E8', '#132238', '#C68B2C'],
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  designStyle,
  onSelectStyle,
  largeText,
  onToggleLargeText,
  isDark,
  onToggleDark,
  onOpenGuide,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Görünüm ve Ayarlar"
      className="fixed inset-0 z-[95] bg-black/70 flex items-end sm:items-center justify-center p-3 animate-m3-pop"
    >
      <div className="theme-card w-full max-w-[420px] max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-5">
        {/* Başlık */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette size={22} />
            <h2 className="theme-heading text-xl font-black">Görünüm &amp; Ayarlar</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları Kapat"
            className="m3-pill-press theme-soft w-11 h-11 flex items-center justify-center font-bold"
          >
            <X size={20} />
          </button>
        </div>

        {/* 3 Tasarım Dili */}
        <div className="space-y-2.5">
          <div className="text-xs font-black uppercase tracking-wider theme-muted">
            Tasarım Dilini Seçin
          </div>
          {STYLE_OPTIONS.map((opt) => {
            const active = designStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectStyle(opt.id)}
                className={`m3-pill-press w-full text-left p-4 rounded-[20px] border-2 flex items-start justify-between gap-3 ${
                  active
                    ? 'theme-accent border-transparent shadow-md'
                    : 'theme-soft border-transparent'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-base font-black leading-snug">{opt.name}</div>
                  <p className={`text-xs font-semibold mt-1 leading-relaxed ${active ? 'opacity-90' : 'theme-muted'}`}>
                    {opt.desc}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2.5">
                    {opt.swatches.map((hex, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: hex }}
                        className="w-5 h-5 rounded-full border border-black/25"
                      />
                    ))}
                  </div>
                </div>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    active ? 'bg-black/20' : 'border-2 border-current opacity-30'
                  }`}
                >
                  {active && <Check size={16} />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Hızlı Okunabilirlik Ayarları */}
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-black uppercase tracking-wider theme-muted">
            Okuma Kolaylığı
          </div>

          <button
            type="button"
            onClick={onToggleLargeText}
            className="m3-pill-press theme-soft w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2.5 text-sm font-extrabold">
              <Type size={19} />
              <span>Büyük Yazı Modu (A+)</span>
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-black ${
                largeText ? 'theme-accent' : 'bg-black/10 dark:bg-white/10'
              }`}
            >
              {largeText ? 'AÇIK' : 'KAPALI'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            className="m3-pill-press theme-soft w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2.5 text-sm font-extrabold">
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
              <span>{isDark ? 'Koyu Tema (Gece)' : 'Açık Tema (Gündüz)'}</span>
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-black theme-accent">
              DEĞİŞTİR
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGuide();
            }}
            className="m3-pill-press theme-soft w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2.5 text-sm font-extrabold">
              <HelpCircle size={19} />
              <span>65+ Kullanım Rehberini Göster</span>
            </span>
            <span className="text-xs font-black opacity-75">AÇ →</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="m3-pill-press theme-accent w-full min-h-[56px] rounded-full text-base font-black"
        >
          Tamam, Kapat
        </button>
      </div>
    </div>
  );
};
