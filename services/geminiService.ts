import { AgentLog, Race, AppErrorInfo } from '../types';

const CACHE_PREFIX = 'tjk_ai_bulletin_v2_';

const getDateCacheKey = (dateStr?: string): string => {
  if (dateStr) return `${CACHE_PREFIX}${dateStr}`;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${CACHE_PREFIX}${y}${m}${d}`;
};

export const getCachedBulletin = (
  dateStr?: string
): { races: Race[]; savedAt: string } | null => {
  try {
    const raw = localStorage.getItem(getDateCacheKey(dateStr));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.races) && parsed.races.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

export const formatGeminiError = (err: unknown): AppErrorInfo => {
  const raw = err instanceof Error ? err.message : String(err || 'Bilinmeyen hata');
  return {
    title: 'Canlı TJK Verisi Alınamadı',
    message: 'Resmi TJK bülten servisine bağlanırken bir sorun oluştu. Birkaç saniye sonra tekrar deneyebilirsiniz.',
    hint: 'İnternet bağlantınızı kontrol edip Yenile butonuna dokunun.',
    raw,
  };
};

export const runAutonomousAgent = async (
  onLog: (log: AgentLog) => void,
  dateStr?: string
): Promise<Race[]> => {
  const emit = (message: string, type: AgentLog['type'] = 'info') => {
    onLog({
      id: Date.now() + Math.floor(Math.random() * 10000),
      timestamp: new Date().toLocaleTimeString('tr-TR'),
      message,
      type,
    });
  };

  const targetLabel = dateStr
    ? `${dateStr.slice(6, 8)}.${dateStr.slice(4, 6)}.${dateStr.slice(0, 4)}`
    : 'Bugün';

  emit(`Canlı TJK sunucusuna bağlanılıyor (${targetLabel})...`, 'info');

  const endpoint = dateStr ? `/api/tjk?date=${encodeURIComponent(dateStr)}` : '/api/tjk';
  const response = await fetch(endpoint, { cache: 'no-store' });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`HTTP ${response.status}: ${errText || response.statusText}`);
  }

  const data = await response.json();
  const races: Race[] = Array.isArray(data?.races) ? data.races : [];

  if (races.length === 0) {
    emit(`${targetLabel} için kayıtlı TJK koşusu bulunamadı.`, 'warning');
    return [];
  }

  const finishedCount = races.filter((r) => r.status === 'FINISHED').length;
  emit(
    `${races.length} koşu yüklendi (${finishedCount} bitmiş koşu doğrulandı).`,
    'success'
  );

  try {
    const savedAt = new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    localStorage.setItem(
      getDateCacheKey(dateStr),
      JSON.stringify({ races, savedAt })
    );
  } catch {
    // ignore storage quota errors
  }

  return races;
};
