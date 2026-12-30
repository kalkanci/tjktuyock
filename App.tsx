import React, { useState, useEffect, useMemo } from 'react';
import { runAutonomousAgent, formatGeminiError, getCachedBulletin, getDemoBulletin } from './services/geminiService';
import { AgentLog, Race, FilterType, AppErrorInfo } from './types';
import { TerminalLog } from './components/TerminalLog';
import { RaceGroup } from './components/RaceGroup';
import { CouponCard } from './components/CouponCard';
import { FilterBar } from './components/FilterBar';
import { RefreshCw, AlertTriangle, Sparkles, Sun, Moon, Play, ChevronDown, ChevronUp, Database, Zap, Trophy, Layers, Terminal } from 'lucide-react';

const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try { const saved = localStorage.getItem('tjk_ai_theme'); return saved ? saved === 'dark' : true; } catch { return true; }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark'); else root.classList.remove('dark');
    try { localStorage.setItem('tjk_ai_theme', isDark ? 'dark' : 'light'); } catch {}
  }, [isDark]);

  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [races, setRaces] = useState<Race[]>([]);
  const [errorInfo, setErrorInfo] = useState<AppErrorInfo | null>(null);
  const [showRawError, setShowRawError] = useState(false);
  const [showLogDrawer, setShowLogDrawer] = useState(false);
  const [dataSourceMode, setDataSourceMode] = useState<'LIVE' | 'CACHE' | 'DEMO' | null>(null);
  const [cachedTime, setCachedTime] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('TÜMÜ');
  const [selectedType, setSelectedType] = useState<FilterType>('TÜMÜ');

  useEffect(() => {
    const cached = getCachedBulletin();
    if (cached && cached.races.length > 0) {
      setRaces(cached.races);
      setCachedTime(cached.savedAt);
      setDataSourceMode('CACHE');
      setSelectedCity(cached.races[0].city);
    }
  }, []);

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
      setCachedTime(new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
      setSelectedType('TÜMÜ');
      if (results.length > 0) setSelectedCity(results[0].city);
    } catch (err: unknown) {
      setErrorInfo(formatGeminiError(err));
      setShowLogDrawer(true);
    } finally {
      setIsRunning(false);
    }
  };

  const handleLoadDemo = () => {
    setErrorInfo(null);
    setRaces(getDemoBulletin());
    setDataSourceMode('DEMO');
    setSelectedCity('TÜMÜ');
    setSelectedType('TÜMÜ');
    setLogs([{ id: Date.now(), timestamp: new Date().toLocaleTimeString('tr-TR'), message: 'Örnek Bülten (Demo) yüklendi. Tüm filtreler ve kupon hesaplayıcı aktif.', type: 'success' }]);
  };

  const availableCities = useMemo(() => Array.from(new Set(races.map((r) => r.city))).sort((a, b) => a.localeCompare(b, 'tr')), [races]);

  useEffect(() => {
    if (selectedCity !== 'TÜMÜ' && availableCities.length > 0 && !availableCities.includes(selectedCity)) {
      setSelectedCity(availableCities[0]);
    }
  }, [availableCities, selectedCity]);

  const filterCounts = useMemo(() => {
    const byCity: Record<string, number> = {};
    races.forEach((r) => { byCity[r.city] = (byCity[r.city] || 0) + 1; });
    const cityScoped = selectedCity === 'TÜMÜ' ? races : races.filter((r) => r.city === selectedCity);
    return {
      total: races.length,
      banko: cityScoped.filter((r) => r.runners.some((run) => run.is_banko)).length,
      surprise: cityScoped.filter((r) => r.runners.some((run) => run.is_surprise)).length,
      byCity,
    };
  }, [races, selectedCity]);

  const filteredRaces = useMemo(() => {
    let list = selectedCity === 'TÜMÜ' ? races : races.filter((r) => r.city === selectedCity);
    if (selectedType === 'BANKO') list = list.filter((r) => r.runners.some((run) => run.is_banko));
    else if (selectedType === 'SÜRPRİZ') list = list.filter((r) => r.runners.some((run) => run.is_surprise));
    return list;
  }, [races, selectedCity, selectedType]);

  const couponCity = useMemo(() => selectedCity !== 'TÜMÜ' ? selectedCity : availableCities[0] || '', [selectedCity, availableCities]);

  const generatedCoupon = useMemo(() => {
    if (!couponCity) return null;
    const pendingRaces = races.filter((r) => r.city === couponCity && r.status !== 'FINISHED').sort((a, b) => a.race_no - b.race_no);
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
    return { legs: couponLegs, name: couponName, cityLabel: `${couponCity} · ${couponName}` };
  }, [races, couponCity]);

  const stats = useMemo(() => {
    const bankoCount = races.reduce((sum, r) => sum + r.runners.filter((run) => run.is_banko).length, 0);
    const finishedCount = races.filter((r) => r.status === 'FINISHED').length;
    return { bankoCount, finishedCount, upcomingCount: races.length - finishedCount };
  }, [races]);

  return (
    <div className="min-h-screen bg-[#F3FAF6] dark:bg-[#0B1310] text-[#0D2118] dark:text-[#E2EFE8] font-sans relative overflow-x-clip transition-colors duration-500">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-emerald-400/20 dark:bg-emerald-500/15 blur-[110px] animate-m3-blob" />
        <div className="absolute top-1/3 -right-28 w-[460px] h-[460px] rounded-full bg-teal-400/15 dark:bg-teal-400/12 blur-[120px] animate-m3-blob-reverse" />
        <div className="absolute -bottom-36 left-1/3 w-[380px] h-[380px] rounded-full bg-amber-300/15 dark:bg-amber-400/10 blur-[110px] animate-m3-blob" />
      </div>
      <header className="fixed top-0 left-0 right-0 z-40 h-[72px] bg-[#F3FAF6]/80 dark:bg-[#0B1310]/80 backdrop-blur-2xl border-b border-emerald-950/10 dark:border-emerald-200/10 transition-colors duration-500">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[16px] bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-400 dark:to-teal-500 text-white dark:text-[#003824] flex items-center justify-center font-black shadow-[0_8px_24px_rgba(16,185,129,0.38)] animate-m3-pop">
              <Zap size={22} className="fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-lg sm:text-xl tracking-tight leading-none">TJK <span className="text-emerald-600 dark:text-emerald-400">AI</span></h1>
                {dataSourceMode === 'DEMO' && <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">Örnek Demo</span>}
                {dataSourceMode === 'CACHE' && cachedTime && <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"><Database size={10} />Önbellek · {cachedTime}</span>}
              </div>
              <p className="text-[11px] text-emerald-950/60 dark:text-[#8CA89A] font-medium mt-0.5">{new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {logs.length > 0 && !isRunning && (
              <button type="button" onClick={() => setShowLogDrawer((v) => !v)} aria-label="Ajan Günlüğünü Göster" className="m3-pill-press h-10 px-3.5 rounded-full bg-emerald-950/5 dark:bg-[#192822] border border-emerald-950/10 dark:border-emerald-200/10 text-emerald-950 dark:text-[#CFE4D8] text-xs font-bold inline-flex items-center gap-1.5">
                <Terminal size={15} /><span className="hidden sm:inline">Günlük</span>
              </button>
            )}
            <button type="button" onClick={() => setIsDark((d) => !d)} aria-label="Tema Değiştir" className="m3-pill-press w-10 h-10 rounded-full bg-emerald-950/5 dark:bg-[#192822] border border-emerald-950/10 dark:border-emerald-200/10 flex items-center justify-center text-emerald-900 dark:text-amber-300">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button type="button" onClick={handleStartAgent} disabled={isRunning} aria-label="Bülteni Yenile" className="m3-pill-press h-10 px-4 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] font-extrabold text-xs inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(16,185,129,0.35)] disabled:opacity-50 disabled:cursor-not-allowed">
              <RefreshCw size={15} className={isRunning ? 'animate-spin' : ''} /><span className="hidden sm:inline">{isRunning ? 'Taranıyor...' : 'Yenile'}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="relative z-10 pt-[72px] pb-20 min-h-screen">
        {isRunning && (
          <div className="fixed inset-0 z-50 bg-[#F3FAF6]/95 dark:bg-[#0B1310]/95 backdrop-blur-2xl pt-24 px-4 sm:px-6 flex flex-col items-center justify-between pb-10">
            <div className="flex-1 flex flex-col justify-center items-center text-center max-w-md">
              <div className="relative w-32 h-32 flex items-center justify-center mb-8">
                <div className="absolute inset-0 rounded-full border-2 border-emerald-400/50 animate-m3-radar" />
                <div style={{ animationDelay: '0.7s' }} className="absolute inset-0 rounded-full border-2 border-teal-400/40 animate-m3-radar" />
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-400 shadow-[0_0_45px_rgba(16,185,129,0.55)] animate-m3-morph flex items-center justify-center text-[#003824]">
                  <Sparkles size={32} />
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight animate-m3-pop">Yapay Zekâ Bülteni Tarıyor...</h2>
              <p className="text-sm text-emerald-950/65 dark:text-[#96B0A2] mt-2.5 leading-relaxed">Koşu saatleri senkronize ediliyor, kesin sonuçlar doğrulanıyor ve sistem kuponu hazırlanıyor.</p>
            </div>
            <div className="w-full max-w-2xl animate-m3-enter"><TerminalLog logs={logs} /></div>
          </div>
        )}
        {!isRunning && showLogDrawer && logs.length > 0 && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 animate-m3-pop"><TerminalLog logs={logs} /></div>
        )}
        {!isRunning && errorInfo && (
          <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 animate-m3-pop">
            <div className="rounded-[32px] bg-white/90 dark:bg-[#1E1415]/95 border border-red-500/30 p-6 sm:p-8 shadow-[0_20px_60px_rgba(239,68,68,0.14)]">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-[18px] bg-red-500/15 border border-red-400/30 flex items-center justify-center text-red-500 dark:text-red-300 shrink-0"><AlertTriangle size={24} /></div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-extrabold text-red-700 dark:text-red-200">{errorInfo.title}</h2>
                  <p className="text-sm text-emerald-950/75 dark:text-[#D5C3C4] mt-1.5 leading-relaxed">{errorInfo.message}</p>
                  {errorInfo.hint && <p className="text-xs text-emerald-950/60 dark:text-[#A99697] mt-2 leading-relaxed">{errorInfo.hint}</p>}
                </div>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={handleStartAgent} className="m3-pill-press flex-1 min-w-[160px] py-3.5 px-5 rounded-full bg-red-600 dark:bg-red-400 text-white dark:text-[#410002] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-red-500/20"><RefreshCw size={16} />Tekrar Dene</button>
                <button type="button" onClick={handleLoadDemo} className="m3-pill-press flex-1 min-w-[180px] py-3.5 px-5 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"><Play size={16} />Örnek Bülten (Demo)</button>
              </div>
              {errorInfo.raw && (
                <div className="mt-4 pt-3 border-t border-red-500/15">
                  <button type="button" onClick={() => setShowRawError((v) => !v)} className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600/80 dark:text-red-300/80 hover:underline">
                    {showRawError ? <ChevronUp size={14} /> : <ChevronDown size={14} />}{showRawError ? 'Teknik Detayı Gizle' : 'Teknik Detayı Göster'}
                  </button>
                  {showRawError && <pre className="mt-2 p-3 rounded-2xl bg-black/80 text-red-200 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap break-words max-h-40">{errorInfo.raw}</pre>}
                </div>
              )}
            </div>
          </div>
        )}
        {!isRunning && races.length === 0 && !errorInfo && (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-10">
            <div className="rounded-[40px] bg-white/85 dark:bg-[#131F1A]/90 backdrop-blur-2xl border border-emerald-950/10 dark:border-emerald-200/12 p-8 sm:p-14 text-center shadow-[0_28px_80px_rgba(0,0,0,0.12)] dark:shadow-[0_32px_90px_rgba(0,0,0,0.55)] animate-m3-enter relative overflow-hidden">
              <div className="w-24 h-24 mx-auto mb-7 rounded-[30px] bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-300 text-[#003824] flex items-center justify-center shadow-[0_18px_50px_rgba(16,185,129,0.45)] animate-m3-float"><Sparkles size={42} /></div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold tracking-wider uppercase mb-5">Material 3 · Canlı Yarış Analiz Motoru</div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.1] max-w-2xl mx-auto">Günlük TJK Bülteni, <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500 dark:from-emerald-300 dark:to-teal-200">Akıllı Kupon &amp; Sonuçlar</span></h2>
              <p className="text-sm sm:text-base text-emerald-950/65 dark:text-[#9AB5A7] mt-5 max-w-xl mx-auto leading-relaxed">Yapay zekâ, koşu saatlerine göre kesinleşen sonuçları doğrular; kalan koşular için banko, sürpriz ve dinamik sistem kuponu üretir.</p>
              <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-lg mx-auto">
                <button type="button" onClick={handleStartAgent} className="m3-shimmer-btn m3-pill-press w-full sm:flex-1 py-4 px-7 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] font-black text-base inline-flex items-center justify-center gap-2.5 shadow-[0_14px_38px_rgba(16,185,129,0.45)]"><Zap size={20} className="fill-current" />Taramayı Başlat</button>
                <button type="button" onClick={handleLoadDemo} className="m3-pill-press w-full sm:w-auto py-4 px-6 rounded-full bg-emerald-950/5 dark:bg-[#1E2E27] border border-emerald-950/15 dark:border-emerald-200/15 text-emerald-950 dark:text-[#DCF0E5] font-extrabold text-sm inline-flex items-center justify-center gap-2"><Play size={16} />Örnek Bülten</button>
              </div>
            </div>
          </section>
        )}
        {!isRunning && races.length > 0 && (
          <>
            <FilterBar cities={availableCities} selectedCity={selectedCity} onCitySelect={setSelectedCity} selectedType={selectedType} onTypeSelect={setSelectedType} counts={filterCounts} />
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
              <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-6">
                <div className="m3-card-lift animate-m3-pop rounded-[24px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0"><Layers size={18} /></div>
                  <div><div className="text-lg sm:text-xl font-black font-mono leading-none">{races.length}</div><div className="text-[11px] text-emerald-950/60 dark:text-[#8CA89A] font-semibold mt-1">Toplam Koşu</div></div>
                </div>
                <div style={{ animationDelay: '70ms' }} className="m3-card-lift animate-m3-pop rounded-[24px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-teal-500/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0"><Zap size={18} /></div>
                  <div><div className="text-lg sm:text-xl font-black font-mono leading-none">{stats.bankoCount}</div><div className="text-[11px] text-emerald-950/60 dark:text-[#8CA89A] font-semibold mt-1">Banko Adayı</div></div>
                </div>
                <div style={{ animationDelay: '140ms' }} className="m3-card-lift animate-m3-pop rounded-[24px] bg-white/85 dark:bg-[#15221D] border border-emerald-950/10 dark:border-emerald-200/10 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[14px] bg-amber-400/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0"><Trophy size={18} /></div>
                  <div><div className="text-lg sm:text-xl font-black font-mono leading-none">{stats.upcomingCount}</div><div className="text-[11px] text-emerald-950/60 dark:text-[#8CA89A] font-semibold mt-1">Kalan Koşu</div></div>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 xl:col-span-8 space-y-5 order-2 lg:order-1">
                  <div className="flex items-center justify-between px-1"><h3 className="text-xs font-extrabold text-emerald-900/60 dark:text-[#8CA89A] uppercase tracking-widest">Bülten Detayı ({filteredRaces.length} koşu)</h3></div>
                  {filteredRaces.length === 0 ? (
                    <div className="rounded-[28px] bg-white/80 dark:bg-[#14201B] border border-emerald-950/10 dark:border-emerald-200/10 p-10 text-center animate-m3-pop">
                      <p className="text-sm font-bold text-emerald-950 dark:text-[#E2EFE8]">Seçili filtreye uygun koşu bulunamadı.</p>
                      <button type="button" onClick={() => { setSelectedCity('TÜMÜ'); setSelectedType('TÜMÜ'); }} className="m3-pill-press mt-4 px-5 py-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824] text-xs font-extrabold">Filtreleri Temizle</button>
                    </div>
                  ) : filteredRaces.map((race, idx) => <RaceGroup key={`${race.city}-${race.race_no}`} race={race} index={idx} />)}
                </div>
                <aside className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[204px] space-y-4 order-1 lg:order-2">
                  {generatedCoupon && <CouponCard legs={generatedCoupon.legs} city={generatedCoupon.cityLabel} />}
                </aside>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default App;
