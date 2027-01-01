import React, { useState, useEffect, useMemo } from 'react';
import {
  runAutonomousAgent,
  formatGeminiError,
  getCachedBulletin,
} from './services/geminiService';
import { AgentLog, Race, Runner, AppErrorInfo } from './types';
import { RaceGroup, getStrengthMeta, simplifyReason } from './components/RaceGroup';
import { CouponCard, CouponOption } from './components/CouponCard';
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

const buildDateOptions = () => {
  const list: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 4; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `${yyyy}${mm}${dd}`;
    const label =
      i === 0
        ? 'Bugün'
        : i === 1
          ? 'Dün'
          : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    list.push({ key, label });
  }
  return list;
};

const App: React.FC = () => {
  const dateOptions = useMemo(() => buildDateOptions(), []);
  const [selectedDate, setSelectedDate] = useState<string>(dateOptions[0].key);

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

  const [selectedCity, setSelectedCity] = useState<string>('TÜMÜ');
  const [selectedCouponId, setSelectedCouponId] = useState<string>('altili');
  const [horseFilter, setHorseFilter] = useState<HorseFilter>('TÜMÜ');
  const [horseQuery, setHorseQuery] = useState<string>('');

  const handleStartAgent = async (dateStr = selectedDate) => {
    if (isRunning) return;
    setIsRunning(true);
    setErrorInfo(null);
    setLogs([]);

    try {
      const results = await runAutonomousAgent((log) => {
        setLogs((prev) => [...prev, log]);
      }, dateStr);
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
    const cached = getCachedBulletin(selectedDate);
    if (cached && cached.races.length > 0) {
      setRaces(cached.races);
      setLastUpdated(cached.savedAt);
      setErrorInfo(null);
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

  const nextUpcomingRace = useMemo(() => {
    return (
      chronologicalRaces.find((r) => r.status !== 'FINISHED') ||
      chronologicalRaces[0] ||
      null
    );
  }, [chronologicalRaces]);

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

  const couponCity = useMemo(() => {
    if (selectedCity !== 'TÜMÜ') return selectedCity;
    return availableCities[0] || '';
  }, [selectedCity, availableCities]);

  const couponOptions = useMemo<CouponOption[]>(() => {
    if (!couponCity) return [];
    const cityAll = races
      .filter((r) => r.city === couponCity)
      .sort((a, b) => a.race_no - b.race_no);
    const openRaces = cityAll.filter((r) => r.status !== 'FINISHED');
    const source = openRaces.length >= 2 ? openRaces : cityAll;
    if (source.length === 0) return [];

    const buildLegs = (slice: Race[], isPlase = false) =>
      slice.map((race, idx) => {
        const sorted = [...race.runners].sort((a, b) => b.confidence - a.confidence);
        const banko = race.runners.find((r) => r.is_banko);
        if (banko) {
          return {
            legNo: idx + 1,
            raceNo: race.race_no,
            horses: [banko.horse_no],
            topHorseName: banko.horse_name,
            isBanko: true,
          };
        }
        const count = isPlase ? 2 : race.runners.some((r) => r.is_surprise) ? 4 : 3;
        return {
          legNo: idx + 1,
          raceNo: race.race_no,
          horses: sorted.slice(0, count).map((r) => r.horse_no),
          topHorseName: sorted[0]?.horse_name,
          isBanko: false,
        };
      });

    const opts: CouponOption[] = [];
    if (source.length >= 6) {
      opts.push({
        id: 'altili',
        label: "6'lı Ganyan",
        shortLabel: "6'lı",
        unitPrice: 0.5,
        legs: buildLegs(source.slice(-6)),
      });
    }
    if (source.length >= 5) {
      opts.push({
        id: 'besli',
        label: "5'li Ganyan",
        shortLabel: "5'li",
        unitPrice: 0.5,
        legs: buildLegs(source.slice(-5)),
      });
    }
    if (source.length >= 4) {
      opts.push({
        id: 'dortlu',
        label: "4'lü Ganyan",
        shortLabel: "4'lü",
        unitPrice: 0.5,
        legs: buildLegs(source.slice(-4)),
      });
    }
    if (source.length >= 3) {
      opts.push({
        id: 'uclu',
        label: "3'lü Ganyan",
        shortLabel: "3'lü",
        unitPrice: 0.5,
        legs: buildLegs(source.slice(-3)),
      });
    }
    if (source.length >= 2) {
      opts.push({
        id: 'cifte',
        label: "2'li Çifte",
        shortLabel: "2'li",
        unitPrice: 1.0,
        legs: buildLegs(source.slice(0, 2)),
      });
    }
    if (source.length >= 7) {
      opts.push({
        id: 'yedili',
        label: "7'li Plase",
        shortLabel: "7'li Plase",
        unitPrice: 0.5,
        legs: buildLegs(source.slice(-7), true),
      });
    }

    if (opts.length === 0) {
      opts.push({
        id: 'tekli',
        label: 'Tekli Ganyan',
        shortLabel: 'Tekli',
        unitPrice: 1.0,
        legs: buildLegs(source.slice(0, 1)),
      });
    }

    return opts;
  }, [races, couponCity]);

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
                'radial-gradient(circle at 78% 18%, rgba(251, 191, 36, 0.34) 0%, rgba(245, 158, 11, 0.12) 34%, transparent 64%), radial-gradient(circle at 22% 46%, rgba(234, 88, 12, 0.22) 0%, transparent 56%), linear-gradient(180deg, rgba(7, 9, 13, 0.38) 0%, rgba(7, 9, 13, 0.26) 38%, rgba(7, 9, 13, 0.82) 100%)',
            }}
          />
        </div>

        <header className="sticky top-0 z-30 px-4 pt-4 pb-2">
          <div className="glass-card rounded-[24px] px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: 'var(--accent)',
                  boxShadow: '0 0 12px var(--accent)',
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
                  className="glass-cta h-10 px-4 rounded-full type-meta font-bold flex items-center gap-2"
                >
                  <Download size={14} />
                  <span>İndir</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate)}
                disabled={isRunning}
                aria-label="Bülteni Yenile"
                className="glass-pill w-10 h-10 rounded-full flex items-center justify-center"
              >
                <RefreshCw
                  size={16}
                  className={isRunning ? 'animate-spin text-accent' : 'text-primary'}
                />
              </button>

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="Ayarlar"
                className="glass-pill w-10 h-10 rounded-full flex items-center justify-center"
              >
                <Settings size={16} className="text-primary" />
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-10 flex-1 px-4 pt-4 pb-32 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {dateOptions.map((opt) => {
                const isSelected = selectedDate === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedDate(opt.key)}
                    className={`shrink-0 h-10 px-4 rounded-full type-meta font-semibold ${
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

          {isRunning && races.length === 0 && (
            <div className="glass-card rounded-[24px] p-6 space-y-2 text-center animate-enter">
              <div className="type-title font-bold text-primary">
                Canlı bülten hazırlanıyor
              </div>
              <p className="type-meta font-normal text-muted">
                Resmi TJK verileri ve koşu oranları alınıyor.
              </p>
            </div>
          )}

          {errorInfo && (
            <div className="glass-card rounded-[24px] p-6 space-y-4">
              <div className="flex items-center gap-2 text-accent">
                <AlertTriangle size={20} />
                <span className="type-body font-bold">{errorInfo.title}</span>
              </div>
              <p className="type-meta font-normal text-muted">{errorInfo.message}</p>
              <button
                type="button"
                onClick={() => handleStartAgent(selectedDate)}
                className="glass-cta w-full h-12 rounded-[16px] type-body font-bold"
              >
                Tekrar Dene
              </button>
            </div>
          )}

          {activeTab === 'TAHMIN' && races.length > 0 && (
            <div className="space-y-6">
              {couponOptions.length > 0 && (
                <CouponCard
                  city={couponCity}
                  options={couponOptions}
                  selectedOptionId={selectedCouponId}
                  onSelectOption={setSelectedCouponId}
                />
              )}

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

          {activeTab === 'SONUCLAR' && races.length > 0 && (
            <div className="space-y-6">
              <section className="glass-card-elevated rounded-[24px] p-6 space-y-6 animate-enter">
                <div className="space-y-2">
                  <div className="type-meta font-semibold uppercase tracking-widest text-accent">
                    İlk 3 İsabet Başarısı
                  </div>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="type-hero font-extrabold font-mono text-primary">
                      {accuracyStats.top3Pct !== null
                        ? `%${accuracyStats.top3Pct}`
                        : `${accuracyStats.finishedCount}/${accuracyStats.totalRaces}`}
                    </span>
                    <span className="type-meta font-medium text-muted">
                      {accuracyStats.finishedCount} / {accuracyStats.totalRaces} koşu bitti
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div
                    className="p-4 rounded-[16px] space-y-2"
                    style={{
                      background: 'var(--glass-inset)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <div className="type-meta font-medium text-muted">1. Tutan</div>
                    <div className="type-title font-mono font-extrabold text-accent">
                      {accuracyStats.hitPct !== null ? `%${accuracyStats.hitPct}` : '—'}
                    </div>
                    <div className="type-meta font-normal text-subtle">
                      {accuracyStats.hitCount} yarış
                    </div>
                  </div>

                  <div
                    className="p-4 rounded-[16px] space-y-2"
                    style={{
                      background: 'var(--glass-inset)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <div className="type-meta font-medium text-muted">İlk 3&apos;te</div>
                    <div className="type-title font-mono font-extrabold text-primary">
                      {accuracyStats.top3Count}
                    </div>
                    <div className="type-meta font-normal text-subtle">
                      plase isabet
                    </div>
                  </div>
                </div>
              </section>

              {finishedRaces.length > 0 ? (
                <div className="space-y-4">
                  {finishedRaces.map((race, idx) => (
                    <RaceGroup
                      key={`${race.city}-${race.race_no}`}
                      race={race}
                      index={idx}
                    />
                  ))}
                </div>
              ) : (
                <div className="glass-card rounded-[24px] p-6 text-center space-y-2">
                  <div className="type-body font-bold text-primary">
                    Henüz sonuçlanan koşu yok
                  </div>
                  <p className="type-meta font-normal text-muted">
                    Yarışlar bittikçe tutma oranları burada otomatik güncellenir.
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'TAKVIM' && races.length > 0 && (
            <div className="space-y-6">
              {nextUpcomingRace && (
                <section className="glass-card-elevated rounded-[24px] p-6 space-y-2 animate-enter">
                  <div className="type-meta font-semibold uppercase tracking-widest text-accent">
                    Sıradaki Koşu
                  </div>
                  <div className="type-hero font-extrabold font-mono text-primary">
                    {nextUpcomingRace.time}
                  </div>
                  <div className="type-title font-bold text-primary">
                    {nextUpcomingRace.city} · {nextUpcomingRace.race_no}. Koşu
                  </div>
                </section>
              )}

              <div className="space-y-2">
                {chronologicalRaces.map((race) => {
                  const top = [...race.runners].sort(
                    (a, b) => (b.confidence || 0) - (a.confidence || 0)
                  )[0];
                  return (
                    <button
                      key={`${race.city}-${race.race_no}`}
                      type="button"
                      onClick={() => {
                        setSelectedCity(race.city);
                        setActiveTab('TAHMIN');
                      }}
                      className="glass-card w-full text-left p-4 rounded-[16px] flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="type-body font-mono font-bold text-accent shrink-0">
                          {race.time}
                        </span>
                        <div className="min-w-0">
                          <div className="type-body font-semibold text-primary truncate">
                            {race.city} · {race.race_no}. Koşu
                          </div>
                          {top && (
                            <div className="type-meta font-normal text-muted truncate">
                              #{top.horse_no} {top.horse_name}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="type-meta font-semibold text-subtle shrink-0">
                        {race.status === 'FINISHED'
                          ? 'Bitti'
                          : race.status === 'RUNNING'
                            ? 'Canlı'
                            : 'Bekliyor'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'ATLAR' && races.length > 0 && (
            <div className="space-y-6">
              {allHorses[0] && (
                <section className="glass-card-elevated rounded-[24px] p-6 space-y-2 animate-enter">
                  <div className="type-meta font-semibold uppercase tracking-widest text-accent">
                    Günün En Yüksek Oranlı Safkanı
                  </div>
                  <div className="flex items-baseline gap-4">
                    <span className="type-hero font-extrabold font-mono text-primary">
                      #{allHorses[0].runner.horse_no}
                    </span>
                    <div className="min-w-0">
                      <div className="type-title font-bold text-primary truncate">
                        {allHorses[0].runner.horse_name}
                      </div>
                      <div className="type-meta font-medium text-muted">
                        {allHorses[0].city} · {allHorses[0].race_no}. Koşu · %
                        {Math.round(allHorses[0].runner.confidence)}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              <div className="space-y-2">
                <div className="glass-card rounded-[16px] px-4 h-12 flex items-center gap-2">
                  <Search size={16} className="text-muted shrink-0" />
                  <input
                    type="text"
                    value={horseQuery}
                    onChange={(e) => setHorseQuery(e.target.value)}
                    placeholder="At adı veya numara ara"
                    className="w-full bg-transparent outline-none type-body text-primary placeholder:opacity-50"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {(['TÜMÜ', 'BANKO', 'SÜRPRİZ'] as HorseFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setHorseFilter(f)}
                      className={`flex-1 h-10 rounded-full type-meta font-semibold ${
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
                      className="glass-card rounded-[16px] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="type-title font-mono font-extrabold text-accent shrink-0">
                            {item.runner.horse_no}
                          </span>
                          <div className="min-w-0">
                            <div className="type-body font-bold text-primary truncate">
                              {item.runner.horse_name}
                            </div>
                            <div className="type-meta font-medium text-muted">
                              {item.city} · {item.race_no}. Koşu · {item.time}
                            </div>
                          </div>
                        </div>
                        <span className="type-body font-mono font-extrabold text-primary shrink-0">
                          %{strength.pct}
                        </span>
                      </div>
                      <p className="type-meta font-normal text-muted">
                        {simplifyReason(item.runner.reason)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>

        <nav
          aria-label="Ana Menü"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[408px] z-40 glass-dock rounded-[24px] p-2 grid grid-cols-4 gap-2"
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
                className={`h-14 rounded-[16px] flex flex-col items-center justify-center gap-2 transition-all ${
                  active ? 'glass-pill-active' : 'text-muted'
                }`}
              >
                <Icon size={18} />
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
