import React, { useState } from 'react';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';

interface OnboardingGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Şehri ve Oyunu Seçin',
    description:
      "Üstteki hipodrom adına dokunun. 6'lı, 5'li, 4'lü, 3'lü Ganyan veya 2'li Çifte kuponunuz en üstte tek bakışta hazır görünür.",
  },
  {
    number: '02',
    title: 'Kuponu Tek Dokunuşla Kopyalayın',
    description:
      'Öne çıkan Banko at en büyük rakamla en üstte yer alır. Hazır kuponu kopyalayabilir veya aşağıda her koşunun detayına bakabilirsiniz.',
  },
  {
    number: '03',
    title: 'Yazıları Büyütün ve Sonuçları İzleyin',
    description:
      'Yazılar küçük gelirse sağ üstteki Ayarlar düğmesinden A+ Büyük Yazı modunu açın. Biten yarışları alt menüdeki Sonuçlar sekmesinden izleyin.',
  },
];

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({
  isOpen,
  onClose,
}) => {
  const [step, setStep] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kullanım Rehberi"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'rgba(5, 7, 11, 0.88)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }}
    >
      <div className="glass-card-elevated w-full max-w-[408px] rounded-[24px] p-6 space-y-6 animate-enter">
        <div className="flex items-center justify-between gap-4">
          <span className="type-meta font-semibold uppercase tracking-widest text-accent">
            Adım {step + 1} / {STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Rehberi Kapat"
            className="glass-pill w-12 h-12 rounded-full flex items-center justify-center"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="type-hero font-extrabold font-mono text-accent">
            {current.number}
          </div>
          <h2 className="type-title font-bold text-primary">
            {current.title}
          </h2>
          <p className="type-body font-normal text-muted">
            {current.description}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {STEPS.map((_, idx) => (
            <div
              key={idx}
              className="h-2 rounded-full flex-1 transition-all"
              style={{
                background:
                  idx === step ? 'var(--accent)' : 'var(--glass-border)',
              }}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="glass-pill h-12 px-4 rounded-[16px] type-body font-semibold flex items-center justify-center gap-2"
            >
              <ChevronLeft size={18} />
              <span>Geri</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                setStep(0);
                onClose();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className="glass-cta flex-1 h-12 px-4 rounded-[16px] type-body font-bold flex items-center justify-center gap-2"
          >
            <span>{isLast ? 'Başla' : 'Devam'}</span>
            {!isLast && <ChevronRight size={18} />}
          </button>
        </div>

        <p className="type-meta font-normal text-subtle text-center">
          Bu rehberi istediğiniz zaman sağ üstteki Ayarlar düğmesinden açabilirsiniz.
        </p>
      </div>
    </div>
  );
};
