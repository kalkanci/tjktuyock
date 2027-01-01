import { Race, AgentLog, AppErrorInfo } from '../types';

let logSequence = 0;

const nextLogId = (): number => {
  logSequence += 1;
  return Date.now() * 1000 + (logSequence % 1000);
};

export const getTurkeyDateKey = (offsetDays = 0): string => {
  const now = new Date();
  const trNow = new Date(
    now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })
  );
  trNow.setDate(trNow.getDate() + offsetDays);
  const yyyy = trNow.getFullYear();
  const mm = String(trNow.getMonth() + 1).padStart(2, '0');
  const dd = String(trNow.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
};

export const getTurkeyMinutes = (): number => {
  const now = new Date();
  const trNow = new Date(
    now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })
  );
  return trNow.getHours() * 60 + trNow.getMinutes();
};

export const getTurkeyTimeFormatted = (): string => {
  return new Date().toLocaleTimeString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getDateCacheKey = (dateStr?: string): string => {
  const key = dateStr || getTurkeyDateKey(0);
  return `tjk_ai_bulletin_v3_${key}`;
};

export interface CachedBulletin {
  races: Race[];
  savedAt: string;
  savedAtTs: number;
  isStale: boolean;
}

export const getCachedBulletin = (dateStr?: string): CachedBulletin | null => {
  try {
    const targetDate = dateStr || getTurkeyDateKey(0);
    const raw = localStorage.getItem(getDateCacheKey(targetDate));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      races?: Race[];
      savedAt?: string;
      savedAtTs?: number;
    };
    if (Array.isArray(parsed.races) && parsed.races.length > 0) {
      const savedAtTs = typeof parsed.savedAtTs === 'number' ? parsed.savedAtTs : 0;
      const todayKey = getTurkeyDateKey(0);
      const ttlMs = targetDate === todayKey ? 60_000 : 30 * 60_000;
      const isStale = Date.now() - savedAtTs > ttlMs;
      return {
        races: parsed.races,
        savedAt: parsed.savedAt || '',
        savedAtTs,
        isStale,
      };
    }
    return null;
  } catch {
    return null;
  }
};

export const saveCachedBulletin = (races: Race[], dateStr?: string): void => {
  try {
    const payload = {
      races,
      savedAt: getTurkeyTimeFormatted(),
      savedAtTs: Date.now(),
    };
    localStorage.setItem(getDateCacheKey(dateStr), JSON.stringify(payload));
  } catch {
    // ignore
  }
};

export const formatGeminiError = (error: unknown): AppErrorInfo => {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : JSON.stringify(error);

  const lower = raw.toLowerCase();

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return {
      title: 'Bağlantı Hatası',
      message:
        'Canlı TJK sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
      raw,
    };
  }

  return {
    title: 'Bülten Alınamadı',
    message: 'Resmi TJK verileri alınırken geçici bir sorun oluştu.',
    hint: 'Birkaç saniye sonra Yenile düğmesine dokunarak tekrar deneyebilirsiniz.',
    raw,
  };
};

export const runAutonomousAgent = async (
  onLog: (log: AgentLog) => void,
  dateStr?: string,
  forceFresh = false
): Promise<Race[]> => {
  const log = (msg: string, type: 'info' | 'success' | 'warning' = 'info') => {
    onLog({
      id: nextLogId(),
      message: msg,
      timestamp: getTurkeyTimeFormatted(),
      type,
    });
  };

  const targetDate = dateStr || getTurkeyDateKey(0);
  const params = new URLSearchParams();
  params.set('date', targetDate);
  if (forceFresh) {
    params.set('_t', String(Date.now()));
  }

  const endpoint = `/api/tjk?${params.toString()}`;
  log(`Resmi TJK bülteni güncelleniyor (${targetDate})...`, 'info');

  const response = await fetch(endpoint, {
    cache: 'no-store',
    headers: {
      'Cache-Control': 'no-cache',
    },
  });

  if (!response.ok) {
    throw new Error(`TJK API yanıt hatası (${response.status})`);
  }

  const data = await response.json();
  const races: Race[] = Array.isArray(data?.races) ? data.races : [];

  if (races.length > 0) {
    saveCachedBulletin(races, targetDate);
    const finishedCount = races.filter((r) => r.status === 'FINISHED').length;
    log(
      `${races.length} koşu güncellendi (${finishedCount} sonuçlandı).`,
      'success'
    );
  } else {
    log('Bu tarih için yayınlanmış TJK koşusu bulunamadı.', 'warning');
  }

  return races;
};
