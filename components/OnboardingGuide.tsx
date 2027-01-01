import React from 'react';
import { Sparkles, MapPin, Ticket, Type, CheckCircle2 } from 'lucide-react';

interface OnboardingGuideProps {
  onClose: () => void;
}

export const OnboardingGuide: React.FC<OnboardingGuideProps> = ({ onClose }) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nasıl Kullanılır Rehberi"
      className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4 animate-m3-pop"
    >
      <div className="w-full max-w-[400px] max-h-[90vh] overflow-y-auto rounded-[32px] bg-[#FFFFFF] dark:bg-[#16211C] border-2 border-[#0B6B46] dark:border-[#66E3AA] p-6 shadow-2xl space-y-5">
        {/* Başlık */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-[22px] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] flex items-center justify-center shadow-md">
            <Sparkles size={32} />
          </div>
          <h2 className="text-2xl font-black text-[#0B2218] dark:text-[#F3FBF7] leading-tight">
            TJK AI&apos;ya Hoş Geldiniz
          </h2>
          <p className="text-sm font-bold text-[#2F4F40] dark:text-[#B0CEBF]">
            3 kolay adımda nasıl kullanacağınızı görün:
          </p>
        </div>

        {/* 3 Sade Adım */}
        <div className="space-y-3">
          <div className="rounded-[22px] bg-[#F2F8F5] dark:bg-[#1E2E27] border-2 border-[#D4E6DC] dark:border-[#2F463B] p-4 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] font-black text-lg flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0B2218] dark:text-[#F3FBF7] flex items-center gap-1.5">
                <MapPin size={16} className="text-[#0B6B46] dark:text-[#66E3AA]" />
                <span>Şehir ve Kupon Seçin</span>
              </h3>
              <p className="text-sm font-semibold text-[#2B4739] dark:text-[#BDD6C9] mt-1 leading-relaxed">
                Üstten istediğiniz şehri (Antalya, İzmir gibi) ve kuponu (6&apos;lı, 5&apos;li, 4&apos;lü, 3&apos;lü) seçin.
              </p>
            </div>
          </div>

          <div className="rounded-[22px] bg-[#F2F8F5] dark:bg-[#1E2E27] border-2 border-[#D4E6DC] dark:border-[#2F463B] p-4 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] font-black text-lg flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0B2218] dark:text-[#F3FBF7] flex items-center gap-1.5">
                <Ticket size={16} className="text-[#0B6B46] dark:text-[#66E3AA]" />
                <span>Tek Bakışta Ne Oynanacağını Görün</span>
              </h3>
              <p className="text-sm font-semibold text-[#2B4739] dark:text-[#BDD6C9] mt-1 leading-relaxed">
                Yeşil <strong>TEK</strong> yazan atlar en güçlü bankolardır. <strong>Kuponu Kopyala</strong> tuşuna basıp hemen kullanabilirsiniz.
              </p>
            </div>
          </div>

          <div className="rounded-[22px] bg-[#F2F8F5] dark:bg-[#1E2E27] border-2 border-[#D4E6DC] dark:border-[#2F463B] p-4 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] font-black text-lg flex items-center justify-center shrink-0">
              3
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0B2218] dark:text-[#F3FBF7] flex items-center gap-1.5">
                <Type size={16} className="text-[#0B6B46] dark:text-[#66E3AA]" />
                <span>Yazıyı Büyütün &amp; Sonuçları İzleyin</span>
              </h3>
              <p className="text-sm font-semibold text-[#2B4739] dark:text-[#BDD6C9] mt-1 leading-relaxed">
                Yazılar küçük gelirse sağ üstteki <strong>A+</strong> tuşuna basın. Alttaki <strong>Sonuçlar</strong> sekmesinden tutan yarışları canlı izleyin.
              </p>
            </div>
          </div>
        </div>

        {/* Büyük Kapat / Başla Butonu */}
        <button
          type="button"
          onClick={onClose}
          className="m3-pill-press w-full min-h-[58px] rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-lg font-black flex items-center justify-center gap-2 shadow-lg"
        >
          <CheckCircle2 size={22} />
          <span>Anladım, Başlayalım</span>
        </button>

        <p className="text-xs font-bold text-center text-[#3D5E4E] dark:text-[#98BCAE]">
          Bu rehberi istediğiniz zaman sağ üstteki <strong>?</strong> tuşundan tekrar açabilirsiniz.
        </p>
      </div>
    </div>
  );
};
