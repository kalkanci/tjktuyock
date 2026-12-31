import React, { useState, useEffect, useMemo } from 'react';
import { runAutonomousAgent, formatGeminiError, getCachedBulletin } from './services/geminiService';
import { AgentLog, Race, FilterType, AppErrorInfo } from './types';
import { TerminalLog } from './components/TerminalLog';
import { RaceGroup } from './components/RaceGroup';
import { CouponCard } from './components/CouponCard';
import { FilterBar } from './components/FilterBar';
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
  Layers,
  Terminal,
  Calendar,
  Search,
  Clock,
  Flame,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';

type MobileTab = 'SONUCLAR' | 'TAKVIM' | 'ATLAR' | 'TAHMIN';

const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try { const saved = localStorage.getItem('tjk_ai_theme'); return saved ? saved === 'dark' : true; } catch { return true; }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark'); else root.classList.remove('dark');
    try { localStorage.setItem('tjk_ai_theme', isDark ? 'dark' : 'light'); } catch {}
  }, [isDark]);

  const [activeTab, setActiveTab] = useState<MobileTab>('TAKVIM');
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);
  const [showRawError, setShowRawError] = useState(false);
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  const [dataSourceMode, setDataSourceMode] = useState<'LIVE' | 'CACHE' | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('TÜMÜ');
  const [horseFilter, setHorseFilter] = useState<FilterType>('TÜMÜ');
  const [horseQuery, setHorseQuery] = useState<string>('');

  const handleStartAgent = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setErrorInfo(null);
    setShowRawError(false);
    setLogs([]);
    try {
      const results = await runAutonomousAgent((log) => setLogs((prev) => [...prev, log]));
      setRaces(results);
      setDataSourceMode('LIVE');
      if (results.length > 0) {
        const hasFinished = results.some((r) => r.status === 'FINISHED' || r.status === 'RUNNING');
        setActiveTab((prev) => (prev === 'TAKVIM' && hasFinished ? 'SONUCLAR' : prev));
      }
    } catch (err: unknown) {
      setErrorInfo(formatGeminiError(err));
      setShowLogDrawer(true);
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    const cached = getCachedBulletin();
    if (cached && cached.races.length > 0) {
      setRaces(cached.races);
      setDataSourceMode('CACHE');
    }
    handleStartAgent();
  }, []);

  const availableCities = useMemo(
    () => Array.from(new Set(races.map((r) => r.city))).sort((a, b) => a.localeCompare(b, 'tr')),
    [races]
  );

  useEffect(() => {
    if (selectedCity !== 'TÜMÜ' && availableCities.length > 0 && !availableCities.includes(selectedCity)) {
      setSelectedCity('TÜMÜ');
    }
  }, [availableCities, selectedCity]);

  const filterCounts = useMemo(() => {
    const byCity: Record<string, number> = {};
    races.forEach((r) => { byCity[r.city] = (byCity[r.city] || 0) + 1; });
    return { total: races.length, byCity };
  }, [races]);

  const cityRaces = useMemo(
    () => (selectedCity === 'TÜMÜ' ? races : races.filter((r) => r.city === selectedCity)),
    [races, selectedCity]
  );

  // 1. Canlı Sonuçlar sekmesi (FINISHED veya RUNNING)
  const liveAndFinishedRaces = useMemo(
    () => cityRaces.filter((r) => r.status === 'FINISHED' || r.status === 'RUNNING'),
    [cityRaces]
  );

  // 2. Koşu Takvimi (saate göre sıralı)
  const scheduleRaces = useMemo(
    () => [...cityRaces].sort((a, b) => a.time.localeCompare(b.time) || a.race_no - b.race_no),
    [cityRaces]
  );

  // 3. Atlar sekmesi (tüm safkanlar arama + Banko/Sürpriz filtreli)
  const flatHorses = useMemo(() => {
    const items = cityRaces.flatMap((race) =>
      race.runners.map((runner) => ({
        ...runner,
        city: race.city,
        race_no: race.race_no,
        time: race.time,
        status: race.status,
        isWinner: race.status === 'FINISHED' && race.actual_winner_no === runner.horse_no,
      }))
    );

    return items.filter((item) => {
      if (horseFilter === 'BANKO' && !item.is_banko) return false;
      if (horseFilter === 'SÜRPRİZ' && !item.is_surprise) return false;
      if (horseQuery.trim()) {
        const q = horseQuery.trim().toLowerCase();
        return (
          item.horse_name.toLowerCase().includes(q) ||
          item.reason.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cityRaces, horseFilter, horseQuery]);

  // 4. Tahmin sekmesi (Kupon + Bankolar + Koşu tahmin kartları)
  const couponCity = useMemo(
    () => (selectedCity !== 'TÜMÜ' ? selectedCity : availableCities[0] || ''),
    [selectedCity, availableCities]
  );

  const generatedCoupon = useMemo(() => {
    if (!couponCity) return null;
    const pendingRaces = races
      .filter((r) => r.city === couponCity && r.status !== 'FINISHED')
      .sort((a, b) => a.race_no - b.race_no);
    if (pendingRaces.length === 0) return null;
    const couponLegs: number[][] = [];
    const maxLegs = Math.min(6, pendingRaces.length);
    for (let i = 0; i < maxLegs; i++) {
      const race = pendingRaces[i];
      const banko = race.runners.find((r) => r.is_banko);
      if (banko) couponLegs.push([banko.horse_no]);
      else {
        const sortedRunners = [...race.runners].sort((a, b) => b.confidence - a.confidence);
        const count = race.runners.some((r) => r.is_surprise) ? 4 : 3;
        couponLegs.push(sortedRunners.slice(0, count).map((r) => r.horse_no));
      }
    }
    const couponName = ['Tekli', 'Çifte', 'Üçlü', 'Dörtlü', 'Beşli', 'Altılı'][maxLegs - 1] + ' Ganyan';
    return { legs: couponLegs, cityLabel: `${couponCity} · ${couponName}` };
  }, [races, couponCity]);

  const stats = useMemo(() => {
    const finished = cityRaces.filter((r) => r.status === 'FINISHED');
    const hits = finished.filter((r) => r.success_rate === 'HIT').length;
    const close = finished.filter((r) => r.success_rate === 'CLOSE').length;
    const bankoCount = cityRaces.reduce((sum, r) => sum + r.runners.filter((run) => run.is_banko).length, 0);
    return {
      finishedCount: finished.length,
      hits,
      close,
      hitRate: finished.length > 0 ? Math.round((hits / finished.length) * 100) : null,
      bankoCount,
    };
  }, [cityRaces]);

  const tabs: { id: MobileTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'SONUCLAR', label: 'Sonuçlar', icon: <Trophy size={19} />, badge: liveAndFinishedRaces.length },
    { id: 'TAKVIM', label: 'Takvim', icon: <Calendar size={19} />, badge: scheduleRaces.length },
    { id: 'ATLAR', label: 'Atlar', icon: <Layers size={19} />, badge: flatHorses.length },
    { id: 'TAHMIN', label: 'Tahmin', icon: <Sparkles size={19} />, badge: stats.bankoCount },
  ];

  return (
    <div className="min-h-screen bg-[#E7F2EC] dark:bg-[#050A08] flex justify-center transition-colors duration-500">
      {/* Strictly Mobile-Only Centered App Frame (440px) */}
      <div className="w-full max-w-[440px] min-h-screen bg-[#F3FAF6] dark:bg-[#0B1310] text-[#0D2118] dark:text-[#E2EFE8] font-sans relative overflow-x-clip shadow-[0_0_80px_rgba(0,0,0,0.28)] border-x border-emerald-950/10 dark:border-emerald-200/10">
        {/* Ambient Material 3 Expressive Blobs */}
        <div className="pointer-events-none fixed inset-0 max-w-[440px] mx-auto overflow-hidden z-0">
          <div className="absolute -top-24 -left-20 w-72 h-72 rounded-full bg-emerald-400/20 dark:bg-emerald-500/15 blur-[90px] animate-m3-blob" />
          <div className="absolute top-1/2 -right-24 w-72 h-72 rounded-full bg-teal-400/15 dark:bg-teal-400/12 blur-[95px] animate-m3-blob-reverse" />
        </div>

        {/* Compact Mobile M3 Top App Bar */}
        <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-40 h-16 bg-[#F3FAF6]/85 dark:bg-[#0B1310]/85 backdrop-blur-2xl border-b border-emerald-950/10 dark:border-emerald-200/10 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[15px] bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-400 dark:to-teal-500 text-white dark:text-[#003824] flex items-center justify-center shadow-[0_6px_18px_rgba(16,185,129,0.38)] animate-m3-pop">
              <Zap size={19} className="fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-black text-base tracking-tight leading-none">
                  TJK <span className="text-emerald-600 dark:text-emerald-400">AI</span>
                </h1>
                {dataSourceMode === 'LIVE' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-extrabold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    CANLI
                  </span>
                )}
              </div>
              <p className="text-[10px] text-emerald-950/60 dark:text-[#8CA89A] font-medium mt-0.5">
                {new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {logs.length > 0 && !isRunning && (
              <button
                type="button"
                onClick={() => setShowLogDrawer((v) => !v)}
                aria-label="Günlük"
                className="m3-pill-press w-9 h-9 rounded-full bg-emerald-950/5 dark:bg-[#192822] border border-emerald-950/10 dark:border-emerald-200/10 flex items-center justify-center text-emerald-950 dark:text-[#CFE4D8]"
              >
                <Terminal size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Tema Değiştir"
              className="m3-pill-press w-9 h-9 rounded-full bg-emerald-950/5 dark:bg-[#192822] border border-emerald-950/10 dark:border-emerald-200/10 flex items-center justify-center text-emerald-900 dark:text-amber-300"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={handleStartAgent}
              disabled={isRunning}
              aria-label="Canlı Yenile"
              className="m3-pill-press w-9 h-9 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] flex items-center justify-center shadow-[0_6px_18px_rgba(16,185,129,0.38)] disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRunning ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        {/* Main Scroll Area */}
        <main className="relative z-10 pt-16 pb-28 min-h-screen">
          {/* Kinetic Scanning Overlay */}
          {isRunning && (
            <div className="fixed inset-0 max-w-[440px] mx-auto z-50 bg-[#F3FAF6]/96 dark:bg-[#0B1310]/96 backdrop-blur-2xl pt-20 px-4 flex flex-col justify-between pb-8">
              <div className="flex-1 flex flex-col justify-center items-center text-center">
                <div className="relative w-28 h-28 flex items-center justify-center mb-6">
                  <div className="absolute inset-0 rounded-full border-2 border-emerald-400/50 animate-m3-radar" />
                  <div style={{ animationDelay: '0.7s' }} className="absolute inset-0 rounded-full border-2 border-teal-400/40 animate-m3-radar" />
                  <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-400 shadow-[0_0_40px_rgba(16,185,129,0.55)] animate-m3-morph flex items-center justify-center text-[#003824]">
                    <Sparkles size={26} />
                  </div>
                </div>
                <h2 className="text-xl font-black tracking-tight animate-m3-pop">Canlı TJK Verisi Çekiliyor...</h2>
                <p className="text-xs text-emerald-950/65 dark:text-[#96B0A2] mt-2 leading-relaxed px-4">
                  Program, koşu takvimi, safkanlar ve kesin sonuçlar ücretsiz resmi kaynaktan yükleniyor.
                </p>
              </div>
              <div className="animate-m3-enter">
                <TerminalLog logs={logs} />
              </div>
            </div>
          )}

          {/* Optional Terminal Drawer */}
          {!isRunning && showLogDrawer && logs.length > 0 && (
            <div className="px-3 pt-3 animate-m3-pop">
              <TerminalLog logs={logs} />
            </div>
          )}

          {/* Error Card */}
          {!isRunning && errorInfo && (
            <div className="px-3 pt-4 animate-m3-pop">
              <div className="rounded-[28px] bg-white/95 dark:bg-[#1E1415]/95 border border-red-500/30 p-5 shadow-xl">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-red-500/15 text-red-500 dark:text-red-300 flex items-center justify-center shrink-0">
                    <AlertTriangle size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-sm font-extrabold text-red-700 dark:text-red-200">{errorInfo.title}</h2>
                    <p className="text-xs text-emerald-950/75 dark:text-[#D5C3C4] mt-1">{errorInfo.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStartAgent}
                  className="m3-pill-press mt-4 w-full py-3 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] font-extrabold text-xs inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw size={14} />
                  Canlı Veriyi Tekrar Çek
                </button>
                {errorInfo.raw && (
                  <div className="mt-3 pt-2 border-t border-red-500/15">
                    <button
                      type="button"
                      onClick={() => setShowRawError((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600/80 dark:text-red-300/80"
                    >
                      {showRawError ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      {showRawError ? 'Detayı Gizle' : 'Teknik Detay'}
                    </button>
                    {showRawError && (
                      <pre className="mt-2 p-2.5 rounded-xl bg-black/80 text-red-200 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-words max-h-32">
                        {errorInfo.raw}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* City Selector Bar */}
          {!isRunning && races.length > 0 && (
            <FilterBar
              cities={availableCities}
              selectedCity={selectedCity}
              onCitySelect={setSelectedCity}
              counts={filterCounts}
            />
          )}

          {/* Tab Views */}
          {!isRunning && races.length > 0 && (
            <div key={`${activeTab}-${selectedCity}`} className="px-3 pt-1 space-y-4 animate-m3-enter">
              {/* TAB 1: CANLI SONUÇLAR */}
              {activeTab === 'SONUCLAR' && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-[22px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-3 text-center">
                      <div className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-300">{stats.finishedCount}</div>
                      <div className="text-[10px] font-bold text-emerald-950/60 dark:text-[#8CA89A]">Biten Koşu</div>
                    </div>
                    <div className="rounded-[22px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-3 text-center">
                      <div className="text-lg font-black font-mono text-teal-700 dark:text-teal-300">
                        {stats.hitRate !== null ? `%${stats.hitRate}` : '—'}
                      </div>
                      <div className="text-[10px] font-bold text-emerald-950/60 dark:text-[#8CA89A]">Tam İsabet</div>
                    </div>
                    <div className="rounded-[22px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-3 text-center">
                      <div className="text-lg font-black font-mono text-amber-600 dark:text-amber-300">{stats.hits + stats.close}</div>
                      <div className="text-[10px] font-bold text-emerald-950/60 dark:text-[#8CA89A]">İlk-3 İsabet</div>
                    </div>
                  </div>

                  {liveAndFinishedRaces.length === 0 ? (
                    <div className="rounded-[28px] bg-white/85 dark:bg-[#14201B] border border-emerald-950/10 dark:border-emerald-200/10 p-7 text-center animate-m3-pop">
                      <Trophy size={32} className="mx-auto text-emerald-500/60 mb-3" />
                      <h3 className="text-sm font-extrabold">Henüz Sonuçlanan Koşu Yok</h3>
                      <p className="text-xs text-emerald-950/60 dark:text-[#8CA89A] mt-1.5 leading-relaxed">
                        Günün yarışları başladığında canlı sonuçlar ve tahmin isabet durumu burada otomatik görünür.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('TAKVIM')}
                        className="m3-pill-press mt-4 px-5 py-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] text-xs font-extrabold"
                      >
                        Koşu Takvimine Git
                      </button>
                    </div>
                  ) : (
                    liveAndFinishedRaces.map((race, idx) => (
                      <RaceGroup key={`${race.city}-${race.race_no}`} race={race} index={idx} />
                    ))
                  )}
                </>
              )}

              {/* TAB 2: KOŞU TAKVİMİ */}
              {activeTab === 'TAKVIM' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-xs font-extrabold uppercase tracking-widest text-emerald-900/60 dark:text-[#8CA89A]">
                      Günün Koşu Takvimi ({scheduleRaces.length})
                    </h2>
                  </div>

                  {scheduleRaces.map((race, idx) => {
                    const isFinished = race.status === 'FINISHED';
                    const isLive = race.status === 'RUNNING';
                    const topPick = race.runners[0];
                    return (
                      <div
                        key={`${race.city}-${race.race_no}`}
                        style={{ animationDelay: `${Math.min(idx * 55, 360)}ms` }}
                        className="m3-card-lift animate-m3-pop rounded-[24px] bg-white/90 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/12 p-4 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className={`px-3 py-2 rounded-[16px] font-mono text-xs font-black flex items-center gap-1 ${isLive ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300' : isFinished ? 'bg-emerald-950/10 dark:bg-white/10 text-emerald-950/60 dark:text-[#8CA89A]' : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'}`}>
                              <Clock size={12} />
                              {race.time}
                            </div>
                            <div>
                              <div className="text-sm font-extrabold">{race.city} · {race.race_no}. Koşu</div>
                              <div className="text-[11px] text-emerald-950/60 dark:text-[#8CA89A] mt-0.5">
                                {race.runners.length} öne çıkan safkan
                              </div>
                            </div>
                          </div>

                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${isFinished ? 'bg-emerald-950/10 dark:bg-white/10 text-emerald-900/65 dark:text-[#96B0A2]' : isLive ? 'bg-amber-400 text-[#3B2500] animate-pulse' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
                            {isFinished ? 'Bitti' : isLive ? 'Canlı' : 'Bekliyor'}
                          </span>
                        </div>

                        {topPick && (
                          <div className="mt-3 pt-2.5 border-t border-emerald-950/8 dark:border-emerald-200/8 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Zap size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span className="font-bold truncate">
                                #{topPick.horse_no} {topPick.horse_name}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('TAHMIN')}
                              className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0"
                            >
                              Tahmine Git →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: ATLAR / SAFKANLAR */}
              {activeTab === 'ATLAR' && (
                <div className="space-y-3">
                  {/* Search + Filter */}
                  <div className="rounded-[24px] bg-white/90 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-3 space-y-2.5">
                    <div className="relative">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-900/45 dark:text-[#8CA89A]" />
                      <input
                        type="text"
                        value={horseQuery}
                        onChange={(e) => setHorseQuery(e.target.value)}
                        placeholder="At adı, jokey veya hipodrom ara..."
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-full bg-emerald-950/5 dark:bg-[#0E1713] border border-emerald-950/10 dark:border-emerald-200/10 text-xs font-medium outline-none focus:border-emerald-400"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['TÜMÜ', 'BANKO', 'SÜRPRİZ'] as FilterType[]).map((ft) => (
                        <button
                          key={ft}
                          type="button"
                          onClick={() => setHorseFilter(ft)}
                          className={`m3-pill-press py-2 rounded-full text-[11px] font-extrabold ${
                            horseFilter === ft
                              ? ft === 'SÜRPRİZ'
                                ? 'bg-amber-400 text-[#3B2500]'
                                : 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824]'
                              : 'bg-emerald-950/5 dark:bg-[#1D2D26] text-emerald-950/70 dark:text-[#9AB5A7]'
                          }`}
                        >
                          {ft === 'TÜMÜ' ? 'Tüm Atlar' : ft === 'BANKO' ? 'Bankolar' : 'Sürprizler'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {flatHorses.length === 0 ? (
                    <div className="rounded-[24px] bg-white/80 dark:bg-[#14201B] p-8 text-center text-xs font-bold text-emerald-900/60 dark:text-[#8CA89A]">
                      Aramaya uygun safkan bulunamadı.
                    </div>
                  ) : (
                    flatHorses.map((horse, idx) => (
                      <div
                        key={`${horse.city}-${horse.race_no}-${horse.horse_no}-${idx}`}
                        style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                        className="m3-card-lift animate-m3-pop rounded-[24px] bg-white/90 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/12 p-4"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-mono font-black text-sm shrink-0 ${horse.isWinner ? 'bg-amber-400 text-[#3B2500]' : horse.is_banko ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824]' : 'bg-emerald-950/8 dark:bg-[#1F3029] text-emerald-950 dark:text-[#D1E5DA]'}`}>
                            {horse.horse_no}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-extrabold text-sm truncate flex items-center gap-1.5">
                                {horse.horse_name}
                                {horse.isWinner && <CheckCircle2 size={14} className="text-amber-500 shrink-0" />}
                              </h4>
                              <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                                <TrendingUp size={12} />%{horse.confidence}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/6 dark:bg-white/8 text-emerald-900/75 dark:text-[#B9CFC3]">
                                {horse.city} · {horse.race_no}. Koşu ({horse.time})
                              </span>
                              {horse.is_banko && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                  <Zap size={9} />BANKO
                                </span>
                              )}
                              {horse.is_surprise && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                  <Flame size={9} />SÜRPRİZ
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-emerald-950/65 dark:text-[#9BB5A7] mt-1.5 leading-snug">
                              {horse.reason}
                            </p>
                            <div className="mt-2 h-1.5 w-full rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
                              <div
                                style={{ width: `${Math.max(0, Math.min(100, horse.confidence))}%` }}
                                className={`h-full rounded-full animate-m3-bar ${horse.is_banko ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : horse.is_surprise ? 'bg-gradient-to-r from-amber-500 to-yellow-300' : 'bg-emerald-500/80'}`}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 4: TAHMİN & SİSTEM KUPONU */}
              {activeTab === 'TAHMIN' && (
                <div className="space-y-4">
                  {generatedCoupon ? (
                    <CouponCard legs={generatedCoupon.legs} city={generatedCoupon.cityLabel} />
                  ) : (
                    <div className="rounded-[24px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-5 text-center text-xs text-emerald-950/65 dark:text-[#96B0A2]">
                      Seçili hipodromda henüz başlamamış koşu kalmadığı için yeni kupon oluşturulmadı; aşağıda tüm koşu tahminlerini görebilirsiniz.
                    </div>
                  )}

                  <div className="px-1">
                    <h2 className="text-xs font-extrabold uppercase tracking-widest text-emerald-900/60 dark:text-[#8CA89A]">
                      Koşu Bazlı Tahminler ({cityRaces.length})
                    </h2>
                  </div>

                  {cityRaces.map((race, idx) => (
                    <RaceGroup key={`${race.city}-${race.race_no}`} race={race} index={idx} />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Material 3 Expressive Floating Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[416px] z-40 rounded-[28px] bg-white/92 dark:bg-[#121F1A]/94 backdrop-blur-2xl border border-emerald-950/12 dark:border-emerald-200/15 shadow-[0_14px_40px_rgba(0,0,0,0.22)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-1.5 grid grid-cols-4 gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`m3-pill-press relative py-2 px-1 rounded-[22px] flex flex-col items-center justify-center gap-1 transition-all ${
                  active
                    ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] shadow-[0_8px_22px_rgba(16,185,129,0.4)]'
                    : 'text-emerald-950/65 dark:text-[#96B0A2] hover:bg-emerald-500/10'
                }`}
              >
                <div className="relative">
                  {tab.icon}
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className={`absolute -top-1.5 -right-3 px-1.5 min-w-[16px] h-4 rounded-full text-[9px] font-mono font-black flex items-center justify-center ${active ? 'bg-black/20 text-white dark:bg-[#003824]/25 dark:text-[#003824]' : 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'}`}>
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-extrabold tracking-tight leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default App;
