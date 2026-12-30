import { Race, AgentLog, AppErrorInfo } from "../types";

let logSequence = 0;
const nextLogId = (): number => {
  logSequence += 1;
  return Date.now() * 1000 + (logSequence % 1000);
};

const getTodayCacheKey = (): string => {
  const now = new Date();
  return `tjk_live_bulletin_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

export interface CachedBulletin {
  races: Race[];
  savedAt: string;
}

export const getCachedBulletin = (): CachedBulletin | null => {
  try {
    const raw = localStorage.getItem(getTodayCacheKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedBulletin;
    return Array.isArray(parsed.races) && parsed.races.length > 0 ? parsed : null;
  } catch {
    return null;
  }
};

export const saveCachedBulletin = (races: Race[]): void => {
  try {
    const payload: CachedBulletin = {
      races,
      savedAt: new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
    };
    localStorage.setItem(getTodayCacheKey(), JSON.stringify(payload));
  } catch {}
};

export const formatGeminiError = (error: unknown): AppErrorInfo => {
  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : JSON.stringify(error);
  return {
    title: "Canlı TJK Verisi Alınamadı",
    message: "TJK resmi bülten ve sonuç servisine bağlanırken geçici bir sorun oluştu.",
    hint: "Birkaç saniye sonra Yenile butonuna basarak tekrar deneyebilirsiniz.",
    raw,
  };
};

export const runAutonomousAgent = async (onLog: (log: AgentLog) => void): Promise<Race[]> => {
  const log = (msg: string, type: "info" | "success" | "warning" = "info") => {
    onLog({ id: nextLogId(), message: msg, timestamp: new Date().toLocaleTimeString("tr-TR"), type });
  };

  try {
    log("Canlı TJK veri motoru başlatıldı (ücretsiz resmi kaynak)...", "info");
    const response = await fetch("/api/tjk");
    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`Sunucu yanıtı ${response.status}: ${txt.slice(0, 200)}`);
    }

    log("Resmi TJK programı ve kesin sonuçlar çözümleniyor...", "warning");
    const payload = await response.json();
    if (payload.error) throw new Error(payload.error);

    const races: Race[] = Array.isArray(payload.races) ? payload.races : [];
    if (races.length === 0) {
      throw new Error(payload.meta?.message || "Bugün için aktif TJK yarış verisi bulunamadı.");
    }

    const sortedRaces = races.sort((a, b) =>
      a.city === b.city ? a.race_no - b.race_no : a.city.localeCompare(b.city, "tr")
    );

    saveCachedBulletin(sortedRaces);
    const acc = payload.accuracy;
    if (acc && acc.finished > 0) {
      log(
        `Canlı doğrulama: ${acc.finished} biten koşuda ${acc.hits} tam isabet (%${acc.hitRate}), ${acc.close} ilk-3 yakın sonuç.`,
        "success"
      );
    }
    log(`Canlı TJK bülteni hazır. Toplam ${sortedRaces.length} koşu listelendi.`, "success");
    return sortedRaces;
  } catch (error: unknown) {
    const formatted = formatGeminiError(error);
    log(`HATA: ${formatted.title}`, "warning");
    throw error;
  }
};
