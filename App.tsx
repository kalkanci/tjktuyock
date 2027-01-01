import React, { useState, useEffect, useMemo } from 'react';
import {
  runAutonomousAgent,
  formatGeminiError,
  getCachedBulletin,
} from './services/geminiService';
import { AgentLog, Race, Runner, AppErrorInfo } from './types';
import { TerminalLog } from './components/TerminalLog';
import { RaceGroup, getStrengthMeta, simplifyReason } from './components/RaceGroup';
import { CouponCard, CouponOption, CouponTypeId } from './components/CouponCard';
import { FilterBar } from './components/FilterBar';
import { OnboardingGuide } from './components/OnboardingGuide';
import { SettingsModal, DesignStyleId } from './components/SettingsModal';
import {
  RefreshCw,
  AlertTriangle,
  Sparkles,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  Zap,
  Trophy,
  Calendar,
  Award,
  Search,
  Clock,
  ArrowRight,
  Download,
  X,
  Settings,
} from 'lucide-react';

type MobileTab = 'SONUCLAR' | 'TAKVIM' | 'ATLAR' | 'TAHMIN';
type HorseFilter = 'TÜMÜ' | 'BANKO' | 'SÜRPRİZ';

interface FlatHorse {
  runner: Runner;
  city: string;
  race_no: number;
  time: string;
  status: Race['status'];
}

const buildDateOptions = () => {
  const opts: { ymd: string; label: string; sub: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 4; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const shortDate = d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    const label = i === 0 ? 'Bugün' : i === 1 ? 'Dün' : shortDate;
    opts.push({ ymd, label, sub: shortDate });
  }
  return opts;
};

const App: React.FC = () => {
  const dateOptions = useMemo(() => buildDateOptions(), []);
  const [selectedDate, setSelectedDate] = useState<string>(() => buildDateOptions()[0].ymd);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tjk_ai_theme');
      return saved ? saved === 'dark' : false;
    } catch {
      return false;
    }
  });

  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tjk_ai_large_text') === '1';
    } catch {
      return false;
    }
  });

  const [designStyle, setDesignStyle] = useState<DesignStyleId>(() => {
    try {
      const s = localStorage.getItem('tjk_ai_design_style') as DesignStyleId;
      return s === 'paper' || s === 'swiss' || s === 'club' ? s : 'paper';
    } catch {
      return 'paper';
    }
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tjk_ai_seen_guide_v1') !== '1';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-style', designStyle);
    try {
      localStorage.setItem('tjk_ai_design_style', designStyle);
    } catch {
      // ignore
    }
  }, [designStyle]);

  const handleCloseGuide = () => {
    setShowGuide(false);
    try {
      localStorage.setItem('tjk_ai_seen_guide_v1', '1');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('tjk_ai_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) root.classList.add('large-text');
    else root.classList.remove('large-text');
    try {
      localStorage.setItem('tjk_ai_large_text', largeText ? '1' : '0');
    } catch {
      // ignore
    }
  }, [largeText]);

  const [activeTab, setActiveTab] = useState<MobileTab>('TAHMIN');
  const [selectedCouponType, setSelectedCouponType] = useState<CouponTypeId>('ALTILI');
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);
  const [showRawError, setShowRawError] = useState(false);
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [showInstallTip, setShowInstallTip] = useState(false);
  const [hideInstallBanner, setHideInstallBanner] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() => typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true));

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const [selectedCity, setSelectedCity] = useState<string>('TÜMÜ');
  const [horseFilter, setHorseFilter] = useState<HorseFilter>('TÜMÜ');
  const [horseQuery, setHorseQuery] = useState<string>('');

  const handleStartAgent = async (targetDate = selectedDate) => {
    if (isRunning) return;
    setIsRunning(true);
    setErrorInfo(null);
    setShowRawError(false);
    setLogs([]);

    try {
      const results = await runAutonomousAgent((log) => {
        setLogs((prev) => [...prev, log]);
      }, targetDate);
      setRaces(results);
      setLastUpdated(
        new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err: unknown) {
      setErrorInfo(formatGeminiError(err));
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    setSelectedCity('TÜMÜ');
    const cached = getCachedBulletin(selectedDate);
    if (cached && cached.races.length > 0) {
      setRaces(cached.races);
      setLastUpdated(cached.savedAt);
    } else {
      handleStartAgent(selectedDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const availableCities = useMemo(() => {
    const cities = new Set(races.map((r) => r.city));
    return Array.from(cities).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [races]);

  useEffect(() => {
    if (
      selectedCity !== 'TÜMÜ' &&
      availableCities.length > 0 &&
      !availableCities.includes(selectedCity)
    ) {
      setSelectedCity('TÜMÜ');
    }
  }, [availableCities, selectedCity]);

  const filterCounts = useMemo(() => {
    const byCity: Record<string, number> = {};
    races.forEach((r) => {
      byCity[r.city] = (byCity[r.city] || 0) + 1;
    });
    return { total: races.length, byCity };
  }, [races]);

  const cityRaces = useMemo(() => {
    const list =
      selectedCity === 'TÜMÜ' ? races : races.filter((r) => r.city === selectedCity);
    return [...list].sort((a, b) => {
      if (a.city !== b.city) return a.city.localeCompare(b.city, 'tr');
      return a.race_no - b.race_no;
    });
  }, [races, selectedCity]);

  const chronologicalRaces = useMemo(() => {
    return [...cityRaces].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [cityRaces]);

  const finishedRaces = useMemo(() => {
    return cityRaces.filter((r) => r.status === 'FINISHED');
  }, [cityRaces]);

  const accuracyStats = useMemo(() => {
    const allFinished = races.filter((r) => r.status === 'FINISHED');
    const hitCount = allFinished.filter((r) => r.success_rate === 'HIT').length;
    const top3Count = allFinished.filter(
      (r) => r.success_rate === 'HIT' || r.success_rate === 'CLOSE'
    ).length;
    const finishedCount = allFinished.length;
    const hitPct = finishedCount > 0 ? Math.round((hitCount / finishedCount) * 100) : null;
    const top3Pct = finishedCount > 0 ? Math.round((top3Count / finishedCount) * 100) : null;
    return {
      totalRaces: races.length,
      finishedCount,
      hitCount,
      top3Count,
      hitPct,
      top3Pct,
    };
  }, [races]);

  const allHorses = useMemo<FlatHorse[]>(() => {
    const out: FlatHorse[] = [];
    cityRaces.forEach((race) => {
      race.runners.forEach((runner) => {
        out.push({
          runner,
          city: race.city,
          race_no: race.race_no,
          time: race.time,
          status: race.status,
        });
      });
    });
    return out.sort((a, b) => (b.runner.confidence || 0) - (a.runner.confidence || 0));
  }, [cityRaces]);

  const horseCounts = useMemo(() => {
    return {
      all: allHorses.length,
      banko: allHorses.filter((h) => h.runner.is_banko || (h.runner.confidence || 0) >= 85).length,
      surprise: allHorses.filter((h) => h.runner.is_surprise || (h.runner.confidence || 0) < 70).length,
    };
  }, [allHorses]);

  const filteredHorses = useMemo(() => {
    const q = horseQuery.trim().toLocaleLowerCase('tr');
    return allHorses.filter((item) => {
      if (horseFilter === 'BANKO') {
        if (!item.runner.is_banko && (item.runner.confidence || 0) < 85) return false;
      } else if (horseFilter === 'SÜRPRİZ') {
        if (!item.runner.is_surprise && (item.runner.confidence || 0) >= 70) return false;
      }
      if (q) {
        const hay = `${item.runner.horse_name} ${item.runner.reason} ${item.city} ${item.runner.horse_no}`.toLocaleLowerCase('tr');
        return hay.includes(q);
      }
      return true;
    });
  }, [allHorses, horseFilter, horseQuery]);

  const couponCity = useMemo(() => {
    if (selectedCity !== 'TÜMÜ') return selectedCity;
    return availableCities[0] || '';
  }, [selectedCity, availableCities]);

  const couponOptions = useMemo<CouponOption[]>(() => {
    if (!couponCity) return [];
    const unfinished = races
      .filter((r) => r.city === couponCity && r.status !== 'FINISHED')
      .sort((a, b) => a.race_no - b.race_no);
    const sourceRaces =
      unfinished.length > 0
        ? unfinished
        : races
            .filter((r) => r.city === couponCity)
            .sort((a, b) => a.race_no - b.race_no);

    if (sourceRaces.length === 0) return [];

    const pickGanyanLeg = (race: Race): number[] => {
      const banko = race.runners.find((r) => r.is_banko);
      if (banko) return [banko.horse_no];
      const sorted = [...race.runners].sort((a, b) => b.confidence - a.confidence);
      const count = race.runners.some((r) => r.is_surprise) ? 4 : 3;
      return sorted.slice(0, count).map((r) => r.horse_no);
    };

    const pickPlaseLeg = (race: Race): number[] => {
      const banko = race.runners.find((r) => r.is_banko);
      if (banko) return [banko.horse_no];
      const sorted = [...race.runners].sort((a, b) => b.confidence - a.confidence);
      return sorted.slice(0, 2).map((r) => r.horse_no);
    };

    const options: CouponOption[] = [];

    if (sourceRaces.length >= 6) {
      const target = sourceRaces.slice(-6);
      options.push({
        id: 'ALTILI',
        shortLabel: "6'lı Ganyan",
        fullName: 'Altılı Ganyan',
        legs: target.map(pickGanyanLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 0.5,
        hint: 'Son 6 koşuya göre hazırlandı',
      });
    }

    if (sourceRaces.length >= 5) {
      const target = sourceRaces.slice(-5);
      options.push({
        id: 'BESLI',
        shortLabel: "5'li Ganyan",
        fullName: 'Beşli Ganyan',
        legs: target.map(pickGanyanLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 0.5,
        hint: 'Son 5 koşuya göre hazırlandı',
      });
    }

    if (sourceRaces.length >= 4) {
      const target = sourceRaces.slice(-4);
      options.push({
        id: 'DORTLU',
        shortLabel: "4'lü Ganyan",
        fullName: 'Dörtlü Ganyan',
        legs: target.map(pickGanyanLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 0.5,
        hint: 'Son 4 koşuya göre hazırlandı',
      });
    }

    if (sourceRaces.length >= 3) {
      const target = sourceRaces.slice(-3);
      options.push({
        id: 'UCLU',
        shortLabel: "3'lü Ganyan",
        fullName: 'Üçlü Ganyan',
        legs: target.map(pickGanyanLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 0.5,
        hint: 'Son 3 koşuya göre hazırlandı',
      });
    }

    if (sourceRaces.length >= 2) {
      const target = sourceRaces.slice(0, 2);
      options.push({
        id: 'CIFTE',
        shortLabel: "2'li Çifte",
        fullName: 'Çifte Bahis',
        legs: target.map(pickGanyanLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 1.0,
        hint: 'Sıradaki 2 ardışık koşu',
      });
    }

    if (sourceRaces.length >= 7) {
      const target = sourceRaces.slice(-7);
      options.push({
        id: 'YEDILI_PLASE',
        shortLabel: "7'li Plase",
        fullName: 'Yedili Plase',
        legs: target.map(pickPlaseLeg),
        legRaceNos: target.map((r) => r.race_no),
        unitPrice: 0.5,
        hint: "Her ayakta ilk 2'ye girecek atlar",
      });
    }

    return options;
  }, [races, couponCity]);

  const renderAccuracyCard = (compact = false) => (
    <section
      aria-label="Bugünün Tutma Oranları"
      className="rounded-[28px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C8D9CF] dark:border-[#2F4239] p-4 shadow-sm animate-m3-pop"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-[14px] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] flex items-center justify-center shrink-0">
            <Trophy size={18} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0C2017] dark:text-[#F2FBF6] leading-tight">
              Bugünün Tutma Karnesi
            </h2>
            {!compact && (
              <p className="text-xs font-semibold text-[#3B594A] dark:text-[#9FC0B0]">
                Canlı sonuçlarla otomatik hesaplanır
              </p>
            )}
          </div>
        </div>
        {lastUpdated && (
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#EAF3EE] dark:bg-[#24342D] text-[#1D4735] dark:text-[#B9DBCA]">
            {lastUpdated}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-[20px] bg-[#F2F6F3] dark:bg-[#223029] border border-[#D4E2DA] dark:border-[#32463D] p-3 text-center">
          <div className="text-xl font-black font-mono text-[#0D2118] dark:text-[#F2FBF6]">
            {accuracyStats.finishedCount}/{accuracyStats.totalRaces}
          </div>
          <div className="text-xs font-extrabold text-[#274638] dark:text-[#B5D2C3] mt-1">
            Biten Yarış
          </div>
        </div>

        <div className="rounded-[20px] bg-[#E2F5EB] dark:bg-[#133526] border border-[#0B6B46]/30 dark:border-[#66E3AA]/35 p-3 text-center">
          <div className="text-xl font-black font-mono text-[#085436] dark:text-[#78F0B8]">
            {accuracyStats.hitPct !== null ? `%${accuracyStats.hitPct}` : '—'}
          </div>
          <div className="text-xs font-extrabold text-[#0B4F34] dark:text-[#B9F2D6] mt-1">
            1. Tutan
          </div>
          <div className="text-[11px] font-bold text-[#255C45] dark:text-[#8FD1B2] mt-0.5">
            {accuracyStats.hitCount} yarış
          </div>
        </div>

        <div className="rounded-[20px] bg-[#E3EEFF] dark:bg-[#172C4B] border border-[#1D4ED8]/30 dark:border-[#7DB3FF]/35 p-3 text-center">
          <div className="text-xl font-black font-mono text-[#1E3A8A] dark:text-[#96C2FF]">
            {accuracyStats.top3Pct !== null ? `%${accuracyStats.top3Pct}` : '—'}
          </div>
          <div className="text-xs font-extrabold text-[#1E3A8A] dark:text-[#BBD7FF] mt-1">
            İlk 3&apos;te
          </div>
          <div className="text-[11px] font-bold text-[#2D4F9E] dark:text-[#96BDFA] mt-0.5">
            {accuracyStats.top3Count} yarış
          </div>
        </div>
      </div>

      {accuracyStats.finishedCount > 0 ? (
        <div className="mt-3 pt-2.5 border-t border-[#E1ECE5] dark:border-[#2A3B33]">
          <div className="flex items-center justify-between text-xs font-bold text-[#2A4A3B] dark:text-[#B2D0C1] mb-1.5">
            <span>İlk 3 İsabet Başarısı</span>
            <span className="font-mono font-extrabold">%{accuracyStats.top3Pct}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E1ECE5] dark:bg-[#273830] overflow-hidden">
            <div
              style={{ width: `${accuracyStats.top3Pct ?? 0}%` }}
              className="h-full rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] animate-m3-bar"
            />
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs font-bold text-[#345445] dark:text-[#9BBCAE] text-center bg-[#F3F7F4] dark:bg-[#131C18] rounded-[16px] py-2 px-3">
          Yarışlar bittikçe tutma oranları burada otomatik görünür.
        </p>
      )}
    </section>
  );

  return (
       <div className="min-h-screen theme-outer flex justify-center">
      <div className="w-full max-w-[440px] min-h-screen theme-page flex flex-col relative shadow-2xl border-x border-black/10 dark:border-white/10">
        <header className="sticky top-0 z-40 theme-page border-b-2 border-[var(--border-card)] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-11 h-11 rounded-[16px] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] flex items-center justify-center shrink-0 shadow-sm">
                <Zap size={22} className="fill-current" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="font-black text-lg tracking-tight leading-none">
                    TJK <span className="text-[#0B6B46] dark:text-[#66E3AA]">AI</span>
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-[10px] font-extrabold tracking-wider">
                    CANLI
                  </span>
                </div>
                <p className="text-xs font-bold text-[#375245] dark:text-[#9BBCAE] mt-0.5 truncate">
                  {new Date().toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setLargeText((v) => !v)}
                aria-label="Büyük Yazı Modunu Aç veya Kapat"
                title="Büyük Yazı Modu"
                className={`m3-pill-press min-w-[46px] h-11 px-2.5 rounded-full text-sm font-black border-2 flex items-center justify-center ${
                  largeText
                    ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA]'
                    : 'bg-[#FFFFFF] dark:bg-[#1B2621] text-[#11241B] dark:text-[#E5F2EB] border-[#C8D8CE] dark:border-[#31443B]'
                }`}
              >
                A+
              </button>

                      <button
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="Görünüm ve Ayarlar"
                title="Görünüm ve Ayarlar"
                className="m3-pill-press w-11 h-11 rounded-full bg-[#FFFFFF] dark:bg-[#1B2621] border-2 border-[#C8D8CE] dark:border-[#31443B] flex items-center justify-center text-[#1B3A2C] dark:text-[#E5F2EB]"
              >
                <Settings size={19} />
              </button>

              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate)}
                disabled={isRunning}
                aria-label="Canlı Veriyi Yenile"
                className="m3-pill-press w-11 h-11 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] flex items-center justify-center shadow-sm disabled:opacity-50"
              >
                <RefreshCw size={19} className={isRunning ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          </header>

        <main className="flex-1 px-3.5 pt-4 pb-28 space-y-4">
          {!isStandalone && !hideInstallBanner && (
            <div className="rounded-[24px] bg-[#E8F4ED] dark:bg-[#172820] border-2 border-[#B8D8C6] dark:border-[#2E4D3E] px-3.5 py-3 shadow-sm">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-[14px] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] flex items-center justify-center shrink-0">
                    <Download size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#0C2419] dark:text-[#ECF7F1] leading-tight truncate">Telefona Uygulama Olarak Ekle</div>
                    <div className="text-xs font-semibold text-[#2E5443] dark:text-[#A9CBB9] leading-tight mt-0.5 truncate">Tek dokunuşla ana ekrandan hızlı açın</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      if (installPrompt) {
                        installPrompt.prompt();
                        const choice = await installPrompt.userChoice;
                        if (choice?.outcome === 'accepted') setIsStandalone(true);
                        setInstallPrompt(null);
                      } else {
                        setShowInstallTip((v) => !v);
                      }
                    }}
                    className="m3-pill-press min-h-[40px] px-3.5 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-xs font-extrabold"
                  >
                    İndir
                  </button>
                  <button
                    type="button"
                    onClick={() => setHideInstallBanner(true)}
                    aria-label="Kurulum kartını kapat"
                    className="m3-pill-press w-9 h-9 rounded-full bg-[#FFFFFF] dark:bg-[#1E3128] border border-[#C0D6C9] dark:border-[#345042] flex items-center justify-center text-[#1B3A2C] dark:text-[#D5EAE0]"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              {showInstallTip && (
                <p className="mt-2.5 pt-2 border-t border-[#CBE2D5] dark:border-[#2C483A] text-xs font-bold text-[#1A4331] dark:text-[#BDE0CE]">
                  Tarayıcı menüsünden 'Ana Ekrana Ekle' seçeneğine dokunun.
                </p>
              )}
            </div>
          )}
          <div
            role="group"
            aria-label="Tarih Seçici"
            className="grid grid-cols-4 gap-1.5"
          >
            {dateOptions.map((opt) => {
              const isActive = opt.ymd === selectedDate;
              return (
                <button
                  key={opt.ymd}
                  type="button"
                  onClick={() => setSelectedDate(opt.ymd)}
                  disabled={isRunning}
                  aria-pressed={isActive}
                  className={`m3-pill-press min-h-[48px] rounded-[18px] border-2 font-extrabold text-xs px-1 flex flex-col items-center justify-center leading-tight transition-colors disabled:opacity-60 ${isActive ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA] shadow-sm' : 'bg-[#FFFFFF] dark:bg-[#18231E] text-[#1B3A2C] dark:text-[#D5EAE0] border-[#C8D8CE] dark:border-[#31443B]'}`}
                >
                  <span>{opt.label}</span>
                  {(opt.label === 'Bugün' || opt.label === 'Dün') && (
                    <span className={`text-[10px] font-bold ${isActive ? 'text-white/85 dark:text-[#052919]/80' : 'text-[#4C6B5D] dark:text-[#98BCAE]'}`}>
                      {opt.sub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {isRunning && (
            <div className="rounded-[30px] bg-[#FFFFFF] dark:bg-[#18231E] border-2 border-[#0B6B46]/35 dark:border-[#66E3AA]/40 p-6 text-center space-y-4 animate-m3-pop">
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-[#0B6B46]/50 dark:border-[#66E3AA]/50 animate-m3-radar" />
                <div className="w-16 h-16 bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] animate-m3-morph flex items-center justify-center shadow-md">
                  <Sparkles size={28} />
                </div>
              </div>
              <h2 className="text-xl font-black">Canlı TJK Bülteni Yükleniyor...</h2>
              <p className="text-sm font-semibold text-[#335143] dark:text-[#A4C3B4]">
                Bugünün yarışları, at puanları ve sonuçları resmi TJK kaynağından alınıyor.
              </p>
              {logs.length > 0 && <TerminalLog logs={logs} />}
            </div>
          )}

          {!isRunning && showLogDrawer && logs.length > 0 && (
            <div className="animate-m3-pop">
              <TerminalLog logs={logs} />
            </div>
          )}

          {!isRunning && errorInfo && (
            <div className="rounded-[28px] bg-[#FEF2F2] dark:bg-[#2A1416] border-2 border-[#DC2626]/40 p-5 space-y-4 animate-m3-pop">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-[16px] bg-[#DC2626] text-white flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold text-[#991B1B] dark:text-[#FECACA]">
                    {errorInfo.title}
                  </h2>
                  <p className="text-sm font-semibold text-[#7F1D1D] dark:text-[#FCA5A5] mt-1">
                    {errorInfo.message}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate)}
                className="m3-pill-press w-full min-h-[54px] rounded-full bg-[#DC2626] text-white font-extrabold text-base flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} />
                <span>Canlı Veriyi Tekrar Dene</span>
              </button>

              {errorInfo.raw && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowRawError((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#991B1B] dark:text-[#FCA5A5]"
                  >
                    {showRawError ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{showRawError ? 'Teknik Detayı Gizle' : 'Teknik Detayı Göster'}</span>
                  </button>
                  {showRawError && (
                    <pre className="mt-2 p-3 rounded-2xl bg-black/85 text-red-200 font-mono text-xs overflow-x-auto whitespace-pre-wrap break-words max-h-40">
                      {errorInfo.raw}
                    </pre>
                  )}
                </div>
              )}
            </div>
          )}

          {!isRunning && races.length > 0 && (
            <>
              {activeTab === 'SONUCLAR' && (
                <div className="space-y-4">
                  {renderAccuracyCard(false)}

                  <FilterBar
                    cities={availableCities}
                    selectedCity={selectedCity}
                    onCitySelect={setSelectedCity}
                    counts={filterCounts}
                  />

                  {finishedRaces.length === 0 ? (
                    <div className="rounded-[28px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C8D9CF] dark:border-[#2F4239] p-6 text-center space-y-4 animate-m3-pop">
                      <div className="w-14 h-14 mx-auto rounded-[20px] bg-[#E3F4EA] dark:bg-[#1E342A] text-[#0B6B46] dark:text-[#66E3AA] flex items-center justify-center">
                        <Clock size={28} />
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold">Henüz Sonuçlanan Yarış Yok</h3>
                        <p className="text-sm font-semibold text-[#365446] dark:text-[#A4C3B4] mt-1.5 leading-relaxed">
                          Bugünün yarışları tamamlandıkça kazanan atlar ve tutma oranları burada otomatik açılır.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('TAKVIM')}
                        className="m3-pill-press w-full min-h-[56px] rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-base font-extrabold flex items-center justify-center gap-2 shadow-sm"
                      >
                        <Calendar size={20} />
                        <span>Koşu Takvimine Git</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {finishedRaces.map((race, idx) => (
                        <RaceGroup
                          key={`${race.city}-${race.race_no}`}
                          race={race}
                          index={idx}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'TAKVIM' && (
                <div className="space-y-4">
                  <FilterBar
                    cities={availableCities}
                    selectedCity={selectedCity}
                    onCitySelect={setSelectedCity}
                    counts={filterCounts}
                  />

                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#2A4B3C] dark:text-[#A9C7B7]">
                      Günün Koşu Takvimi ({chronologicalRaces.length})
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {chronologicalRaces.map((race, idx) => {
                      const topPick = [...race.runners].sort(
                        (a, b) => (b.confidence || 0) - (a.confidence || 0)
                      )[0];
                      const strength = topPick ? getStrengthMeta(topPick) : null;
                      const isFinished = race.status === 'FINISHED';
                      const isLive = race.status === 'RUNNING';

                      return (
                        <div
                          key={`${race.city}-${race.race_no}`}
                          style={{ animationDelay: `${Math.min(idx * 40, 280)}ms` }}
                          className="m3-card-lift animate-m3-enter rounded-[26px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C8D9CF] dark:border-[#2F4239] p-4 space-y-3 shadow-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="px-3 py-1.5 rounded-[14px] bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] font-mono text-sm font-black shrink-0">
                                {race.time || '--:--'}
                              </span>
                              <div className="min-w-0">
                                <div className="text-base font-extrabold truncate">
                                  {race.city}
                                </div>
                                <div className="text-xs font-bold text-[#385748] dark:text-[#A2C1B1]">
                                  {race.race_no}. Koşu
                                </div>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 px-3 py-1 rounded-full text-xs font-extrabold ${
                                isFinished
                                  ? 'bg-[#E2EBE5] dark:bg-[#2A3A32] text-[#284236] dark:text-[#BDD6C9]'
                                  : isLive
                                    ? 'bg-[#FEF3C7] dark:bg-[#52340A] text-[#92400E] dark:text-[#FDE68A]'
                                    : 'bg-[#E3F4EA] dark:bg-[#18382A] text-[#0B5C3C] dark:text-[#78F0B8]'
                              }`}
                            >
                              {isFinished ? 'BİTTİ' : isLive ? 'KOŞUYOR' : 'BEKLİYOR'}
                            </span>
                          </div>

                          {topPick && strength && (
                            <div className="rounded-[18px] bg-[#F3F8F5] dark:bg-[#121C18] border border-[#DCE8E0] dark:border-[#263830] px-3.5 py-2.5 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#3B594A] dark:text-[#98BCAE]">
                                  Öne Çıkan Tahmin
                                </div>
                                <div className="text-sm font-extrabold truncate mt-0.5">
                                  #{topPick.horse_no} {topPick.horse_name}
                                </div>
                              </div>
                              <span
                                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-extrabold ${strength.badgeClass}`}
                              >
                                %{strength.pct} · {strength.shortLabel}
                              </span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCity(race.city);
                              setActiveTab('TAHMIN');
                            }}
                            className="m3-pill-press w-full min-h-[48px] rounded-full bg-[#E6F2EB] dark:bg-[#22342C] text-[#0B3D28] dark:text-[#E5F6ED] text-sm font-extrabold flex items-center justify-center gap-2"
                          >
                            <span>Tahmine Git</span>
                            <ArrowRight size={17} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'ATLAR' && (
                <div className="space-y-4">
                  <FilterBar
                    cities={availableCities}
                    selectedCity={selectedCity}
                    onCitySelect={setSelectedCity}
                    counts={filterCounts}
                  />

                  <div className="relative">
                    <Search
                      size={20}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#3B594A] dark:text-[#9ABCAE]"
                    />
                    <input
                      type="text"
                      value={horseQuery}
                      onChange={(e) => setHorseQuery(e.target.value)}
                      placeholder="At adı veya jokey ara..."
                      className="w-full h-14 pl-12 pr-4 rounded-[22px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C4D6CC] dark:border-[#31453C] text-base font-bold text-[#0F221A] dark:text-[#F2FBF6] placeholder:text-[#587466] dark:placeholder:text-[#86A696] focus:outline-none focus:border-[#0B6B46] dark:focus:border-[#66E3AA]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'TÜMÜ', label: 'Tümü', count: horseCounts.all },
                        { id: 'BANKO', label: 'Bankolar', count: horseCounts.banko },
                        { id: 'SÜRPRİZ', label: 'Sürpriz', count: horseCounts.surprise },
                      ] as const
                    ).map((btn) => {
                      const active = horseFilter === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => setHorseFilter(btn.id)}
                          className={`m3-pill-press min-h-[54px] px-2 py-2 rounded-[20px] border-2 flex flex-col items-center justify-center leading-tight ${
                            active
                              ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] border-[#0B6B46] dark:border-[#66E3AA] shadow-sm'
                              : 'bg-[#FFFFFF] dark:bg-[#19231F] text-[#142920] dark:text-[#E5F2EB] border-[#CBDAD1] dark:border-[#30433A]'
                          }`}
                        >
                          <span className="text-sm font-extrabold">{btn.label}</span>
                          <span className="text-xs font-mono font-bold opacity-85 mt-0.5">
                            ({btn.count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {filteredHorses.length === 0 ? (
                    <div className="rounded-[26px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C8D9CF] dark:border-[#2F4239] p-6 text-center">
                      <p className="text-base font-extrabold">Aramanıza uygun at bulunamadı.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredHorses.map((item, idx) => {
                        const strength = getStrengthMeta(item.runner);
                        const plainReason = simplifyReason(item.runner.reason);
                        return (
                          <div
                            key={`${item.city}-${item.race_no}-${item.runner.horse_no}-${idx}`}
                            className="m3-card-lift rounded-[26px] bg-[#FFFFFF] dark:bg-[#19231F] border-2 border-[#C8D9CF] dark:border-[#2F4239] p-4 shadow-sm"
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black font-mono shrink-0 ${
                                  item.runner.is_banko
                                    ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]'
                                    : 'bg-[#E8F1EC] dark:bg-[#25352E] text-[#10261C] dark:text-[#F0F7F3]'
                                }`}
                              >
                                {item.runner.horse_no}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <h3 className="text-lg font-extrabold leading-snug break-words">
                                      {item.runner.horse_name}
                                    </h3>
                                    <p className="text-xs font-bold text-[#375547] dark:text-[#A4C3B4] mt-0.5">
                                      {item.city} · {item.race_no}. Koşu · {item.time}
                                    </p>
                                  </div>
                                  <div
                                    className={`shrink-0 px-3 py-1.5 rounded-[16px] border-2 text-center ${strength.pctBoxClass}`}
                                  >
                                    <div className="text-lg font-black font-mono leading-none">
                                      %{strength.pct}
                                    </div>
                                    <div className="text-[10px] font-extrabold uppercase mt-0.5">
                                      Tahmin
                                    </div>
                                  </div>
                                </div>

                                <div className="mt-2">
                                  <span
                                    className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full ${strength.badgeClass}`}
                                  >
                                    {strength.label}
                                  </span>
                                </div>

                                <div className="mt-2.5 h-2.5 w-full rounded-full bg-[#E1ECE5] dark:bg-[#273830] overflow-hidden">
                                  <div
                                    style={{ width: `${strength.pct}%` }}
                                    className={`h-full rounded-full ${strength.barClass}`}
                                  />
                                </div>

                                <p className="text-sm font-semibold text-[#2A4236] dark:text-[#C5DBD0] mt-2 leading-relaxed">
                                  {plainReason}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'TAHMIN' && (
                <div className="space-y-4">
       

                  <FilterBar
                    cities={availableCities}
                    selectedCity={selectedCity}
                    onCitySelect={setSelectedCity}
                    counts={filterCounts}
                  />

                 {couponOptions.length > 0 && (
                    <CouponCard
                      city={couponCity}
                      options={couponOptions}
                      selectedType={selectedCouponType}
                      onSelectType={setSelectedCouponType}
                    />
                  )}
                  {accuracyStats.finishedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('SONUCLAR')}
                      className="m3-pill-press w-full theme-card px-4 py-3 text-sm font-extrabold flex items-center justify-between gap-2 shadow-sm"
                    >
                      <span>
                        Bugün Tutma: {accuracyStats.top3Count}/{accuracyStats.finishedCount} (%{accuracyStats.top3Pct})
                      </span>
                      <span className="text-xs font-black opacity-80">
                        Sonuçlara Git →
                      </span>
                    </button>
                  )}

                  <div className="flex items-center justify-between px-1 pt-1">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#2A4B3C] dark:text-[#A9C7B7]">
                      Koşu Bazlı Tahminler ({cityRaces.length})
                    </h2>
                  </div>

                  <div className="space-y-4">
                    {cityRaces.map((race, idx) => (
                      <RaceGroup
                        key={`${race.city}-${race.race_no}`}
                        race={race}
                        index={idx}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>

        <nav
          aria-label="Ana Menü"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-50 theme-page border-t-2 border-[var(--border-card)] px-2 pt-2 pb-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
        >
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'SONUCLAR', label: 'Sonuçlar', Icon: Trophy },
                { id: 'TAKVIM', label: 'Takvim', Icon: Calendar },
                { id: 'ATLAR', label: 'Atlar', Icon: Award },
                { id: 'TAHMIN', label: 'Tahmin', Icon: Sparkles },
              ] as const
            ).map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className="m3-pill-press min-h-[60px] rounded-[20px] flex flex-col items-center justify-center gap-1 px-1"
                >
                  <div
                    className={`w-14 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isActive
                       ? 'theme-accent scale-105'
                        : 'bg-transparent text-[#3A5447] dark:text-[#98BCAE]'
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <span
                    className={`text-xs font-extrabold leading-none ${
                      isActive
                        ? 'text-[#0B6B46] dark:text-[#66E3AA]'
                        : 'text-[#3A5447] dark:text-[#98BCAE]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {showGuide && <OnboardingGuide onClose={handleCloseGuide} />}
        {showSettings && (
          <SettingsModal
            designStyle={designStyle}
            onSelectStyle={setDesignStyle}
            largeText={largeText}
            onToggleLargeText={() => setLargeText((v) => !v)}
            isDark={isDark}
            onToggleDark={() => setIsDark((d) => !d)}
            onOpenGuide={() => setShowGuide(true)}
            onClose={() => setShowSettings(false)}
          />
        )}
      </div>
    </div>
  );
};

export default App;
