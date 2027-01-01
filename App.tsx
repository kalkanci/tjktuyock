import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  runAutonomousAgent,
  formatGeminiError,
  getCachedBulletin,
  getTurkeyDateKey,
  getTurkeyMinutes,
  getTurkeyTimeFormatted,
} from './services/geminiService';
import { AgentLog, Race, Runner, AppErrorInfo } from './types';
import { RaceGroup, getStrengthMeta, simplifyReason } from './components/RaceGroup';
import {
  CouponCard,
  CouponOption,
  CouponLeg,
  CouponVerdict,
} from './components/CouponCard';
import { FilterBar } from './components/FilterBar';
import { OnboardingGuide } from './components/OnboardingGuide';
import { SettingsModal, DesignStyle } from './components/SettingsModal';
import {
  RefreshCw,
  Settings,
  Download,
  Trophy,
  Calendar,
  Award,
  Sparkles,
  Search,
  AlertTriangle,
} from 'lucide-react';

type MobileTab = 'TAHMIN' | 'SONUCLAR' | 'TAKVIM' | 'ATLAR';
type HorseFilter = 'TÜMÜ' | 'BANKO' | 'SÜRPRİZ';

interface FlatHorse {
  runner: Runner;
  city: string;
  race_no: number;
  time: string;
  status: Race['status'];
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const TURKISH_CITIES = [
  'adana',
  'ankara',
  'antalya',
  'bursa',
  'diyarbakır',
  'diyarbakir',
  'elazığ',
  'elazig',
  'istanbul',
  'i̇stanbul',
  'izmir',
  'i̇zmir',
  'kocaeli',
  'şanlıurfa',
  'sanliurfa',
];

const isTurkishCity = (city: string): boolean => {
  const lower = city.toLocaleLowerCase('tr');
  return TURKISH_CITIES.some((tc) => lower.includes(tc));
};

const parseTimeToMinutes = (timeStr?: string): number | null => {
  if (!timeStr) return null;
  const match = timeStr.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
};

const formatCountdown = (diffMins: number): string => {
  if (diffMins <= 0) return 'Şimdi';
  if (diffMins < 60) return `${diffMins} dk sonra`;
  const h = Math.floor(diffMins / 60);
  const m = diffMins % 60;
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa sonra`;
};

const buildDateOptions = () => {
  const offsets = [1, 0, -1, -2, -3];
  const now = new Date();
  const trBase = new Date(
    now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })
  );
  return offsets.map((offset) => {
    const d = new Date(trBase);
    d.setDate(trBase.getDate() + offset);
    const key = getTurkeyDateKey(offset);
    const label =
      offset === 1
        ? 'Yarın'
        : offset === 0
          ? 'Bugün'
          : offset === -1
            ? 'Dün'
            : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    return { key, label, offset };
  });
};

const evaluateCouponOptions = (cityAll: Race[]): CouponOption[] => {
  if (cityAll.length === 0) return [];
  const sortedCity = [...cityAll].sort((a, b) => a.race_no - b.race_no);

  const buildOption = (
    id: string,
    label: string,
    shortLabel: string,
    unitPrice: number,
    slice: Race[],
    isPlase = false
  ): CouponOption => {
    const legs: CouponLeg[] = slice.map((race, idx) => {
      const sorted = [...race.runners].sort((a, b) => b.confidence - a.confidence);
      const banko = race.runners.find((r) => r.is_banko);
      const horses = banko
        ? [banko.horse_no]
        : sorted
            .slice(0, isPlase ? 2 : race.runners.some((r) => r.is_surprise) ? 4 : 3)
            .map((r) => r.horse_no);

      let status: CouponLeg['status'] = 'PENDING';
      if (race.status === 'FINISHED') {
        const winnerHit =
          race.actual_winner_no !== undefined &&
          horses.includes(race.actual_winner_no);
        const plaseHit =
          isPlase &&
          (winnerHit || race.success_rate === 'HIT' || race.success_rate === 'CLOSE');
        status = winnerHit || plaseHit ? 'HIT' : 'MISS';
      } else if (race.status === 'RUNNING') {
        status = 'RUNNING';
      }

      return {
        legNo: idx + 1,
        raceNo: race.race_no,
        time: race.time,
        horses,
        topHorseName: banko ? banko.horse_name : sorted[0]?.horse_name,
        isBanko: Boolean(banko),
        status,
        actualWinnerNo: race.actual_winner_no,
      };
    });

    const finishedLegs = legs.filter(
      (l) => l.status === 'HIT' || l.status === 'MISS'
    ).length;
    const hitLegs = legs.filter((l) => l.status === 'HIT').length;
    const missLegs = legs.filter((l) => l.status === 'MISS').length;
    const playable = legs.every((l) => l.status === 'PENDING');

    let verdict: CouponVerdict = 'OPEN';
    if (missLegs > 0) {
      verdict = 'LOST';
    } else if (finishedLegs === legs.length && legs.length > 0) {
      verdict = 'WON';
    } else if (finishedLegs > 0) {
      verdict = 'ALIVE';
    } else {
      verdict = 'OPEN';
    }

    return {
      id,
      label,
      shortLabel,
      unitPrice,
      legs,
      verdict,
      hitLegs,
      finishedLegs,
      playable,
    };
  };

  const opts: CouponOption[] = [];
  if (sortedCity.length >= 6) {
    opts.push(buildOption('altili', "6'lı Ganyan", "6'lı", 0.5, sortedCity.slice(-6)));
  }
  if (sortedCity.length >= 5) {
    opts.push(buildOption('besli', "5'li Ganyan", "5'li", 0.5, sortedCity.slice(-5)));
  }
  if (sortedCity.length >= 4) {
    opts.push(buildOption('dortlu', "4'lü Ganyan", "4'lü", 0.5, sortedCity.slice(-4)));
  }
  if (sortedCity.length >= 3) {
    opts.push(buildOption('uclu', "3'lü Ganyan", "3'lü", 0.5, sortedCity.slice(-3)));
  }
  if (sortedCity.length >= 2) {
    const open = sortedCity.filter((r) => r.status === 'PENDING');
    const cifteSlice = open.length >= 2 ? open.slice(0, 2) : sortedCity.slice(-2);
    opts.push(buildOption('cifte', "2'li Çifte", "2'li", 1.0, cifteSlice));
  }
  if (sortedCity.length >= 7) {
    opts.push(
      buildOption('yedili', "7'li Plase", "7'li Plase", 0.5, sortedCity.slice(-7), true)
    );
  }
  if (opts.length === 0) {
    opts.push(buildOption('tekli', 'Tekli Ganyan', 'Tekli', 1.0, sortedCity.slice(0, 1)));
  }

  return opts;
};

const App: React.FC = () => {
  const dateOptions = useMemo(() => buildDateOptions(), []);
  const todayKey = useMemo(() => getTurkeyDateKey(0), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  const [nowTrMins, setNowTrMins] = useState<number>(() => getTurkeyMinutes());
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTrMins(getTurkeyMinutes());
    }, 20_000);
    return () => window.clearInterval(id);
  }, []);

  const [designStyle, setDesignStyle] = useState<DesignStyle>(() => {
    try {
      const saved = localStorage.getItem('tjk_ai_design_style_v2') as DesignStyle | null;
      if (saved && ['glass', 'paper', 'swiss', 'club'].includes(saved)) {
        return saved;
      }
      return 'glass';
    } catch {
      return 'glass';
    }
  });

  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tjk_ai_large_text') === '1';
    } catch {
      return false;
    }
  });

  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tjk_ai_guide_seen_v1') !== '1';
    } catch {
      return false;
    }
  });

  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // ignore
      });
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-style', designStyle);
    if (designStyle === 'paper') root.classList.remove('dark');
    else root.classList.add('dark');
    try {
      localStorage.setItem('tjk_ai_design_style_v2', designStyle);
    } catch {
      // ignore
    }
  }, [designStyle]);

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

  const handleCloseGuide = () => {
    setShowGuide(false);
    try {
      localStorage.setItem('tjk_ai_guide_seen_v1', '1');
    } catch {
      // ignore
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const [activeTab, setActiveTab] = useState<MobileTab>('TAHMIN');
  const [isRunning, setIsRunning] = useState(false);
  const [, setLogs] = useState<AgentLog[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const lastFetchTsRef = useRef<number>(0);
  const fetchSeqRef = useRef<number>(0);

  const [selectedCity, setSelectedCity] = useState<string>('TÜMÜ');
  const [selectedCouponId, setSelectedCouponId] = useState<string>('altili');
  const [horseFilter, setHorseFilter] = useState<HorseFilter>('TÜMÜ');
  const [horseQuery, setHorseQuery] = useState<string>('');

  const handleStartAgent = async (dateStr = selectedDate, forceFresh = false) => {
    const reqId = ++fetchSeqRef.current;
    setIsRunning(true);
    setErrorInfo(null);
    setLogs([]);

    try {
      const results = await runAutonomousAgent(
        (log) => {
          if (reqId === fetchSeqRef.current) {
            setLogs((prev) => [...prev, log]);
          }
        },
        dateStr,
        forceFresh
      );
      if (reqId !== fetchSeqRef.current) return;
      setRaces(results);
      setLastUpdated(getTurkeyTimeFormatted());
      lastFetchTsRef.current = Date.now();
      setNowTrMins(getTurkeyMinutes());
    } catch (err: unknown) {
      if (reqId !== fetchSeqRef.current) return;
      setErrorInfo(formatGeminiError(err));
    } finally {
      if (reqId === fetchSeqRef.current) {
        setIsRunning(false);
      }
    }
  };

  useEffect(() => {
    const cached = getCachedBulletin(selectedDate);
    if (cached && cached.races.length > 0) {
      setRaces(cached.races);
      setLastUpdated(cached.savedAt);
      lastFetchTsRef.current = cached.savedAtTs;
      setErrorInfo(null);
      if (selectedDate === todayKey || cached.isStale) {
        handleStartAgent(selectedDate, selectedDate === todayKey);
      }
    } else {
      setRaces([]);
      handleStartAgent(selectedDate, selectedDate === todayKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  useEffect(() => {
    if (selectedDate !== todayKey) return;

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        handleStartAgent(todayKey, true);
      }
    }, 60_000);

    const onVisible = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchTsRef.current > 30_000
      ) {
        handleStartAgent(todayKey, true);
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, todayKey]);

  const isTodaySelected = selectedDate === todayKey;
  const isFutureSelected = selectedDate > todayKey;
  const isPastSelected = selectedDate < todayKey;

  const liveRaces = useMemo(() => {
    return races.map((race) => {
      if (race.status === 'FINISHED') return race;
      if (isFutureSelected) return { ...race, status: 'PENDING' as const };
      if (isPastSelected) return { ...race, status: 'PENDING' as const };
      const raceMins = parseTimeToMinutes(race.time);
      if (raceMins !== null && nowTrMins >= raceMins) {
        return { ...race, status: 'RUNNING' as const };
      }
      return { ...race, status: 'PENDING' as const };
    });
  }, [races, isFutureSelected, isPastSelected, nowTrMins]);

  const availableCities = useMemo(() => {
    const cities = Array.from(new Set(liveRaces.map((r) => r.city)));
    return cities.sort((a, b) => {
      const aTr = isTurkishCity(a) ? 0 : 1;
      const bTr = isTurkishCity(b) ? 0 : 1;
      if (aTr !== bTr) return aTr - bTr;
      return a.localeCompare(b, 'tr');
    });
  }, [liveRaces]);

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
    liveRaces.forEach((r) => {
      byCity[r.city] = (byCity[r.city] || 0) + 1;
    });
    return { total: liveRaces.length, byCity };
  }, [liveRaces]);

  const cityRaces = useMemo(() => {
    const list =
      selectedCity === 'TÜMÜ'
        ? liveRaces
        : liveRaces.filter((r) => r.city === selectedCity);
    return [...list].sort((a, b) => {
      const aTr = isTurkishCity(a.city) ? 0 : 1;
      const bTr = isTurkishCity(b.city) ? 0 : 1;
      if (aTr !== bTr) return aTr - bTr;
      if (a.city !== b.city) return a.city.localeCompare(b.city, 'tr');
      return a.race_no - b.race_no;
    });
  }, [liveRaces, selectedCity]);

  const chronologicalRaces = useMemo(() => {
    return [...cityRaces].sort((a, b) => {
      const tCmp = (a.time || '').localeCompare(b.time || '');
      if (tCmp !== 0) return tCmp;
      const aTr = isTurkishCity(a.city) ? 0 : 1;
      const bTr = isTurkishCity(b.city) ? 0 : 1;
      if (aTr !== bTr) return aTr - bTr;
      return a.race_no - b.race_no;
    });
  }, [cityRaces]);

  const scheduleSummary = useMemo(() => {
    const runningRaces = chronologicalRaces.filter((r) => r.status === 'RUNNING');
    const pendingRaces = chronologicalRaces.filter((r) => {
      if (r.status !== 'PENDING') return false;
      if (!isTodaySelected) return true;
      const mins = parseTimeToMinutes(r.time);
      return mins === null || mins > nowTrMins;
    });
    const activeRace = runningRaces[runningRaces.length - 1] || null;
    const nextRace = pendingRaces[0] || null;
    return { activeRace, nextRace };
  }, [chronologicalRaces, isTodaySelected, nowTrMins]);

  const finishedRaces = useMemo(() => {
    return cityRaces.filter((r) => r.status === 'FINISHED');
  }, [cityRaces]);

  const accuracyStats = useMemo(() => {
    const allFinished = liveRaces.filter((r) => r.status === 'FINISHED');
    const hitCount = allFinished.filter((r) => r.success_rate === 'HIT').length;
    const top3Count = allFinished.filter(
      (r) => r.success_rate === 'HIT' || r.success_rate === 'CLOSE'
    ).length;
    const finishedCount = allFinished.length;
    const hitPct = finishedCount > 0 ? Math.round((hitCount / finishedCount) * 100) : null;
    const top3Pct = finishedCount > 0 ? Math.round((top3Count / finishedCount) * 100) : null;
    return {
      totalRaces: liveRaces.length,
      finishedCount,
      hitCount,
      top3Count,
      hitPct,
      top3Pct,
    };
  }, [liveRaces]);

  const allCityCoupons = useMemo(() => {
    return availableCities.map((city) => {
      const cityList = liveRaces.filter((r) => r.city === city);
      return {
        city,
        options: evaluateCouponOptions(cityList),
      };
    });
  }, [availableCities, liveRaces]);

  const couponCity = useMemo(() => {
    if (selectedCity !== 'TÜMÜ') return selectedCity;
    return availableCities[0] || '';
  }, [selectedCity, availableCities]);

  const couponOptions = useMemo<CouponOption[]>(() => {
    const found = allCityCoupons.find((c) => c.city === couponCity);
    return found ? found.options : [];
  }, [allCityCoupons, couponCity]);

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

  const filteredHorses = useMemo(() => {
    const q = horseQuery.trim().toLocaleLowerCase('tr');
    return allHorses.filter((item) => {
      if (horseFilter === 'BANKO' && !item.runner.is_banko && (item.runner.confidence || 0) < 82) {
        return false;
      }
      if (horseFilter === 'SÜRPRİZ' && !item.runner.is_surprise && (item.runner.confidence || 0) >= 68) {
        return false;
      }
      if (q) {
        const hay = `${item.runner.horse_name} ${item.city} ${item.runner.horse_no}`.toLocaleLowerCase('tr');
        return hay.includes(q);
      }
      return true;
    });
  }, [allHorses, horseFilter, horseQuery]);

  const getRowScheduleStatus = (race: Race): { text: string; accent: boolean } => {
    if (race.status === 'FINISHED') return { text: 'Bitti', accent: false };
    if (isFutureSelected) return { text: 'Yarın', accent: false };
    if (isPastSelected) return { text: 'Sonuç yok', accent: false };
    const raceMins = parseTimeToMinutes(race.time);
    if (race.status === 'RUNNING') {
      if (raceMins !== null && nowTrMins - raceMins > 12) {
        return { text: 'Sonuç bekliyor', accent: true };
      }
      return { text: 'Canlı', accent: true };
    }
    if (raceMins !== null) {
      const diff = raceMins - nowTrMins;
      if (diff > 0) {
        return { text: formatCountdown(diff), accent: diff <= 15 };
      }
    }
    return { text: 'Bekliyor', accent: false };
  };

  return (
    <div
      className="min-h-screen flex justify-center relative"
      style={{ backgroundColor: 'var(--app-bg)' }}
    >
      <div className="w-full max-w-[440px] min-h-screen flex flex-col relative overflow-x-hidden">
        <div
          aria-hidden="true"
          className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] h-full pointer-events-none z-0 overflow-hidden"
        >
          <img
            src="/hero-bg.jpg"
            alt=""
            className="w-full h-full object-cover object-center transition-opacity duration-500"
            style={{ opacity: 'var(--hero-opacity)' }}
          />
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: 'var(--ambient-opacity)',
              background:
                'radial-gradient(circle at 78% 18%, rgba(251, 191, 36, 0.34) 0%, rgba(245, 158, 11, 0.12) 34%, transparent 64%), radial-gradient(circle at 22% 46%, rgba(234, 88, 12, 0.22) 0%, transparent 56%), linear-gradient(180deg, rgba(7, 9, 13, 0.42) 0%, rgba(7, 9, 13, 0.32) 38%, rgba(7, 9, 13, 0.84) 100%)',
            }}
          />
        </div>

        {/* KOMPAKT ÜST BAR */}
        <header className="sticky top-0 z-30 px-4 pt-3 pb-2">
          <div className="glass-card rounded-[16px] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${isRunning ? 'animate-pulse' : ''}`}
                style={{
                  backgroundColor: 'var(--accent)',
                  boxShadow: '0 0 10px var(--accent)',
                }}
              />
              <span className="type-body font-extrabold tracking-tight text-primary">
                TJK AI
              </span>
              {lastUpdated && (
                <span className="type-meta font-mono font-medium text-subtle">
                  {lastUpdated}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {installPrompt && (
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  aria-label="Uygulamayı İndir"
                  className="glass-cta h-8 px-3 rounded-full type-meta font-bold flex items-center gap-1"
                >
                  <Download size={12} />
                  <span>İndir</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate, true)}
                disabled={isRunning}
                aria-label="Bülteni Yenile"
                className="glass-pill w-8 h-8 rounded-full flex items-center justify-center"
              >
                <RefreshCw
                  size={14}
                  className={isRunning ? 'animate-spin text-accent' : 'text-primary'}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="Ayarlar"
                className="glass-pill w-8 h-8 rounded-full flex items-center justify-center"
              >
                <Settings size={14} className="text-primary" />
              </button>
            </div>
          </div>
        </header>

        {/* ANA İÇERİK */}
        <main className="relative z-10 flex-1 px-4 pt-2 pb-28 space-y-4">
          {/* Kompakt Tarih & Şehir Satırı */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {dateOptions.map((opt) => {
                const isSelected = selectedDate === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedDate(opt.key)}
                    className={`shrink-0 h-8 px-3 rounded-full type-meta font-semibold ${
                      isSelected ? 'glass-pill-active' : 'glass-pill'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {availableCities.length > 0 && (
              <FilterBar
                cities={availableCities}
                selectedCity={selectedCity}
                onCitySelect={setSelectedCity}
                counts={filterCounts}
              />
            )}
          </div>

          {isRunning && liveRaces.length === 0 && (
            <div className="glass-card rounded-[16px] p-4 space-y-2 text-center">
              <div className="type-body font-bold text-primary">
                Canlı bülten hazırlanıyor
              </div>
              <p className="type-meta font-normal text-muted">
                Resmi TJK verileri alınıyor.
              </p>
            </div>
          )}

          {!isRunning && !errorInfo && liveRaces.length === 0 && (
            <div className="glass-card rounded-[16px] p-4 space-y-3 text-center">
              <div className="type-body font-bold text-primary">
                {isFutureSelected
                  ? 'Yarının programı henüz yayınlanmadı'
                  : 'Bu tarih için koşu verisi bulunamadı'}
              </div>
              {isFutureSelected && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayKey)}
                  className="glass-cta w-full h-10 rounded-[12px] type-meta font-bold"
                >
                  Bugüne Dön
                </button>
              )}
            </div>
          )}

          {errorInfo && (
            <div className="glass-card rounded-[16px] p-4 space-y-3">
              <div className="flex items-center gap-2 text-accent">
                <AlertTriangle size={16} />
                <span className="type-body font-bold">{errorInfo.title}</span>
              </div>
              <p className="type-meta text-muted">{errorInfo.message}</p>
              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate, true)}
                className="glass-cta w-full h-10 rounded-[12px] type-meta font-bold"
              >
                Tekrar Dene
              </button>
            </div>
          )}

          {/* SEKME 1: TAHMİN (Tek ekranda Kompakt Kupon + Kompakt Koşu Satırları) */}
          {activeTab === 'TAHMIN' && liveRaces.length > 0 && (
            <div className="space-y-4">
              {couponOptions.length > 0 && (
                <CouponCard
                  city={couponCity}
                  options={couponOptions}
                  selectedOptionId={selectedCouponId}
                  onSelectOption={setSelectedCouponId}
                />
              )}

              <div className="space-y-2">
                <div className="type-meta font-semibold uppercase tracking-wider text-muted px-1">
                  Tek Tek Koşular (Detay için dokun)
                </div>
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

          {/* SEKME 2: SONUÇLAR (Hangi Kupon Tuttu + Koşu Sonuçları) */}
          {activeTab === 'SONUCLAR' && liveRaces.length > 0 && (
            <div className="space-y-4">
              {/* Kompakt Günlük Başarı Şeridi */}
              <section className="glass-card-elevated rounded-[16px] p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="type-meta font-semibold text-accent uppercase">
                    İlk 3 İsabet
                  </div>
                  <div className="type-title font-extrabold font-mono text-primary">
                    {accuracyStats.top3Pct !== null
                      ? `%${accuracyStats.top3Pct}`
                      : '—'}
                  </div>
                </div>
                <div className="text-center">
                  <div className="type-meta font-medium text-muted">1. Tutan</div>
                  <div className="type-body font-mono font-bold text-accent">
                    {accuracyStats.hitPct !== null
                      ? `%${accuracyStats.hitPct} (${accuracyStats.hitCount})`
                      : '—'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="type-meta font-medium text-muted">Biten</div>
                  <div className="type-body font-mono font-bold text-primary">
                    {accuracyStats.finishedCount}/{accuracyStats.totalRaces}
                  </div>
                </div>
              </section>

              {/* Hangi Kupon Tuttu? — Şehir Bazlı Kompakt Kupon Karnesi */}
              <section className="glass-card rounded-[16px] p-4 space-y-3">
                <div className="type-meta font-semibold uppercase tracking-wider text-accent">
                  Hangi Kupon Tuttu? (Dokunup İncele)
                </div>
                <div className="space-y-2">
                  {allCityCoupons.map(({ city, options }) => (
                    <div
                      key={city}
                      className="p-3 rounded-[12px] space-y-2"
                      style={{
                        background: 'var(--glass-inset)',
                        border: '1px solid var(--glass-border)',
                      }}
                    >
                      <div className="type-body font-bold text-primary">{city}</div>
                      <div className="flex flex-wrap gap-2">
                        {options.map((opt) => {
                          const color =
                            opt.verdict === 'WON'
                              ? '#34D399'
                              : opt.verdict === 'LOST'
                                ? '#F87171'
                                : opt.verdict === 'ALIVE'
                                  ? '#FBBF24'
                                  : 'var(--app-text-muted)';
                          const text =
                            opt.verdict === 'WON'
                              ? `${opt.shortLabel}: TUTTU`
                              : opt.verdict === 'LOST'
                                ? `${opt.shortLabel}: Yattı (${opt.hitLegs}/${opt.finishedLegs})`
                                : opt.verdict === 'ALIVE'
                                  ? `${opt.shortLabel}: ${opt.hitLegs}/${opt.legs.length} Devam`
                                  : `${opt.shortLabel}: Açık`;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setSelectedCity(city);
                                setSelectedCouponId(opt.id);
                                setActiveTab('TAHMIN');
                              }}
                              className="px-2 py-1 rounded-[8px] type-meta font-semibold"
                              style={{
                                color,
                                background: 'rgba(255, 255, 255, 0.06)',
                                border: `1px solid ${color}`,
                              }}
                            >
                              {text}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {finishedRaces.length > 0 ? (
                <div className="space-y-2">
                  <div className="type-meta font-semibold uppercase tracking-wider text-muted px-1">
                    Biten Koşular
                  </div>
                  {finishedRaces.map((race, idx) => (
                    <RaceGroup
                      key={`${race.city}-${race.race_no}`}
                      race={race}
                      index={idx}
                    />
                  ))}
                </div>
              ) : (
                <div className="glass-card rounded-[16px] p-4 text-center">
                  <p className="type-meta text-muted">
                    Henüz sonuçlanan koşu yok. Yarışlar bittikçe 60 sn&apos;de bir güncellenir.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* SEKME 3: TAKVİM */}
          {activeTab === 'TAKVIM' && liveRaces.length > 0 && (
            <div className="space-y-4">
              {isTodaySelected && (scheduleSummary.activeRace || scheduleSummary.nextRace) && (
                <section className="glass-card-elevated rounded-[16px] p-4 space-y-2">
                  {scheduleSummary.activeRace ? (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="type-meta font-semibold uppercase text-accent">
                          Şu An Koşuyor
                        </div>
                        <div className="type-body font-bold text-primary">
                          {scheduleSummary.activeRace.city} · {scheduleSummary.activeRace.race_no}. Koşu
                        </div>
                      </div>
                      <span className="type-title font-mono font-extrabold text-accent">
                        {scheduleSummary.activeRace.time}
                      </span>
                    </div>
                  ) : null}
                  {scheduleSummary.nextRace && (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="type-meta font-semibold uppercase text-accent">
                          Sıradaki Koşu
                        </div>
                        <div className="type-body font-bold text-primary">
                          {scheduleSummary.nextRace.city} · {scheduleSummary.nextRace.race_no}. Koşu
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="type-title font-mono font-extrabold text-primary">
                          {scheduleSummary.nextRace.time}
                        </div>
                        <div className="type-meta font-semibold text-accent">
                          {(() => {
                            const mins = parseTimeToMinutes(scheduleSummary.nextRace.time);
                            return mins !== null ? formatCountdown(mins - nowTrMins) : '';
                          })()}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {isFutureSelected && chronologicalRaces[0] && (
                <section className="glass-card-elevated rounded-[16px] p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="type-meta font-semibold uppercase text-accent">
                      Yarının İlk Koşusu
                    </div>
                    <div className="type-body font-bold text-primary">
                      {chronologicalRaces[0].city} · {chronologicalRaces[0].race_no}. Koşu
                    </div>
                  </div>
                  <span className="type-title font-mono font-extrabold text-primary">
                    {chronologicalRaces[0].time}
                  </span>
                </section>
              )}

              {isPastSelected && (
                <section className="glass-card-elevated rounded-[16px] p-4 flex items-center justify-between gap-2">
                  <div className="type-body font-bold text-primary">
                    Geçmiş Gün Takvimi
                  </div>
                  <span className="type-body font-mono font-extrabold text-accent">
                    {accuracyStats.finishedCount}/{accuracyStats.totalRaces} Bitti
                  </span>
                </section>
              )}

              <div className="space-y-2">
                {chronologicalRaces.map((race) => {
                  const top = [...race.runners].sort(
                    (a, b) => (b.confidence || 0) - (a.confidence || 0)
                  )[0];
                  const rowStatus = getRowScheduleStatus(race);
                  return (
                    <button
                      key={`${race.city}-${race.race_no}`}
                      type="button"
                      onClick={() => {
                        setSelectedCity(race.city);
                        setActiveTab('TAHMIN');
                      }}
                      className="glass-card w-full text-left px-4 py-3 rounded-[12px] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="type-body font-mono font-bold text-accent shrink-0">
                          {race.time}
                        </span>
                        <div className="min-w-0">
                          <div className="type-body font-semibold text-primary truncate">
                            {race.city} · {race.race_no}. Koşu
                          </div>
                          {top && (
                            <div className="type-meta text-muted truncate">
                              #{top.horse_no} {top.horse_name}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        className={`type-meta font-semibold shrink-0 ${
                          rowStatus.accent ? 'text-accent' : 'text-subtle'
                        }`}
                      >
                        {rowStatus.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SEKME 4: ATLAR */}
          {activeTab === 'ATLAR' && liveRaces.length > 0 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="glass-card rounded-[12px] px-3 h-10 flex items-center gap-2">
                  <Search size={14} className="text-muted shrink-0" />
                  <input
                    type="text"
                    value={horseQuery}
                    onChange={(e) => setHorseQuery(e.target.value)}
                    placeholder="At adı veya numara ara"
                    className="w-full bg-transparent outline-none type-meta text-primary placeholder:opacity-50"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {(['TÜMÜ', 'BANKO', 'SÜRPRİZ'] as HorseFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setHorseFilter(f)}
                      className={`flex-1 h-8 rounded-full type-meta font-semibold ${
                        horseFilter === f ? 'glass-pill-active' : 'glass-pill'
                      }`}
                    >
                      {f === 'TÜMÜ' ? 'Tümü' : f === 'BANKO' ? 'Güçlü' : 'Sürpriz'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {filteredHorses.slice(0, 40).map((item, i) => {
                  const strength = getStrengthMeta(item.runner);
                  return (
                    <div
                      key={`${item.city}-${item.race_no}-${item.runner.horse_no}-${i}`}
                      className="glass-card rounded-[12px] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="type-body font-mono font-extrabold text-accent w-6 text-center shrink-0">
                          {item.runner.horse_no}
                        </span>
                        <div className="min-w-0">
                          <div className="type-body font-bold text-primary truncate">
                            {item.runner.horse_name}
                          </div>
                          <div className="type-meta text-muted truncate">
                            {item.city} {item.race_no}.K · {simplifyReason(item.runner.reason)}
                          </div>
                        </div>
                      </div>
                      <span className="type-meta font-mono font-extrabold text-primary shrink-0">
                        %{strength.pct}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>

        {/* KOMPAKT ALT MENÜ */}
        <nav
          aria-label="Ana Menü"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[408px] z-40 glass-dock rounded-[16px] p-1 grid grid-cols-4 gap-1"
        >
          {(
            [
              { id: 'TAHMIN', label: 'Tahmin', icon: Sparkles },
              { id: 'SONUCLAR', label: 'Sonuçlar', icon: Trophy },
              { id: 'TAKVIM', label: 'Takvim', icon: Calendar },
              { id: 'ATLAR', label: 'Atlar', icon: Award },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`h-12 rounded-[12px] flex flex-col items-center justify-center gap-1 transition-all ${
                  active ? 'glass-pill-active' : 'text-muted'
                }`}
              >
                <Icon size={16} />
                <span className="type-meta font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <OnboardingGuide isOpen={showGuide} onClose={handleCloseGuide} />
        <SettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          designStyle={designStyle}
          onChangeStyle={setDesignStyle}
          largeText={largeText}
          onToggleLargeText={() => setLargeText((v) => !v)}
          onOpenGuide={() => setShowGuide(true)}
        />
      </div>
    </div>
  );
};

export default App;
