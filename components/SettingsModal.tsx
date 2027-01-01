import React from 'react';
import { X, Check, BookOpen, Type } from 'lucide-react';

export type DesignStyle = 'glass' | 'paper' | 'swiss' | 'club';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  designStyle: DesignStyle;
  onChangeStyle: (style: DesignStyle) => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  onOpenGuide: () => void;
}

const STYLES: { id: DesignStyle; name: string; desc: string }[] = [
  {
    id: 'glass',
    name: 'Gece Camı',
    desc: 'Tam ekran gece pisti, sıcak ışık parıltısı ve buzlu cam katmanlar.',
  },
  {
    id: 'paper',
    name: 'Klasik Kağıt Bülten',
    desc: 'Gündüz okuması için fildişi kağıt zemini ve yüksek kontrast.',
  },
  {
    id: 'swiss',
    name: 'İsviçre Dev Rakam',
    desc: 'Siyah zemin üzerinde keskin tipografi ve kırmızı vurgu.',
  },
  {
    id: 'club',
    name: 'Krem & Gece Laciverti',
    desc: 'Lacivert gece teması ve altın tonlu zarif kulüp görünümü.',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  designStyle,
  onChangeStyle,
  largeText,
  onToggleLargeText,
  onOpenGuide,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ayarlar"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{
        background: 'rgba(5, 7, 11, 0.84)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
      onClick={onClose}
    >
      <div
        className="glass-card-elevated w-full max-w-[408px] rounded-[24px] p-6 space-y-6 animate-enter max-h-[88vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="type-title font-bold text-primary">Ayarlar</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları Kapat"
            className="glass-pill w-12 h-12 rounded-full flex items-center justify-center"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-2">
          <div className="type-meta font-semibold uppercase tracking-widest text-muted">
            Görünüm Stili
          </div>
          <div className="space-y-2">
            {STYLES.map((style) => {
              const active = designStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onChangeStyle(style.id)}
                  className={`w-full text-left p-4 rounded-[16px] flex items-center justify-between gap-4 ${
                    active ? 'glass-pill-active' : 'glass-pill'
                  }`}
                >
                  <div className="space-y-2 min-w-0">
                    <div className="type-body font-bold text-primary">
                      {style.name}
                    </div>
                    <div className="type-meta font-normal text-muted">
                      {style.desc}
                    </div>
                  </div>
                  {active && (
                    <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 glass-cta">
                      <Check size={16} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="type-meta font-semibold uppercase tracking-widest text-muted">
            Okuma ve Yardım
          </div>

          <button
            type="button"
            onClick={onToggleLargeText}
            className={`w-full h-14 px-4 rounded-[16px] flex items-center justify-between gap-4 ${
              largeText ? 'glass-pill-active' : 'glass-pill'
            }`}
          >
            <span className="flex items-center gap-2 type-body font-semibold text-primary">
              <Type size={18} />
              <span>Büyük Yazı (A+)</span>
            </span>
            <span className="type-meta font-bold uppercase tracking-wider text-accent">
              {largeText ? 'Açık' : 'Kapalı'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenGuide();
            }}
            className="glass-pill w-full h-14 px-4 rounded-[16px] flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-2 type-body font-semibold text-primary">
              <BookOpen size={18} />
              <span>Kullanım Rehberini Aç</span>
            </span>
            <span className="type-meta font-medium text-muted">3 Adım</span>
          </button>
        </div>
      </div>
    </div>
  );
};
