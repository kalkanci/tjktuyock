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
const nextLogId = (): number => {
  logSequence += 1;
  return Date.now() * 1000 + (logSequence % 1000);
};

const getTodayCacheKey = (): string => {
  const now = new Date();
  return `tjk_ai_bulletin_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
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
  const lower = raw.toLowerCase();
  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("rate limit")) {
    return {
      title: "Gemini API Kotası Aşıldı (429)",
      message: "Tanımlı Gemini API anahtarının ücretsiz veya dakikalık istek kotası dolmuş görünüyor.",
      hint: "Vercel ortam değişkenlerindeki API anahtarının kotasını kontrol edebilir ya da aşağıdan Örnek Bülten (Demo) ile arayüzü inceleyebilirsiniz.",
      raw,
      isQuota: true,
    };
  }
  if (lower.includes("api anahtarı bulunamadı") || lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("401") || lower.includes("403")) {
    return {
      title: "API Anahtarı Geçersiz veya Eksik",
      message: "Gemini servisine bağlanılamadı. Vercel ortam değişkenlerinde geçerli bir GEMINI_API_KEY veya VITE_API_KEY tanımlı olmalıdır.",
      hint: "Vercel Project Settings → Environment Variables bölümünden anahtarı kontrol edip yeniden dağıtım yapın.",
      raw,
    };
  }
  if (lower.includes("json") || lower.includes("format")) {
    return {
      title: "Veri Ayrıştırma Hatası",
      message: "Yapay zekâdan dönen bülten yanıtı beklenen yapısal formatta çözümlenemedi.",
      hint: "Taramayı tekrar başlatarak yeni bir istek gönderebilirsiniz.",
      raw,
    };
  }
  return {
    title: "Analiz Sırasında Hata Oluştu",
    message: "Günlük bülten alınırken beklenmeyen bir sorun yaşandı.",
    hint: "Tekrar deneyebilir veya Örnek Bülten (Demo) modunu açabilirsiniz.",
    raw,
  };
};

export const getDemoBulletin = (): Race[] => [
  {
    city: "İstanbul", race_no: 1, time: "14:00", status: "FINISHED", actual_winner_no: 2,
    result_summary: "2 numaralı KUZEY RÜZGARI son 200'deki sprintiyle kazandı.", success_rate: "HIT",
    runners: [
      { horse_no: 2, horse_name: "KUZEY RÜZGARI", is_banko: true, is_surprise: false, confidence: 92, reason: "Son 3 sentetik pist yarışında yüksek derece ve istikrarlı son düzlük sprinti." },
      { horse_no: 5, horse_name: "ALTIN ADIM", is_banko: false, is_surprise: false, confidence: 78, reason: "Mesafe uyumu güçlü, ön grupta rahat tempo bulabilir." },
      { horse_no: 8, horse_name: "GÖKTEPE", is_banko: false, is_surprise: true, confidence: 61, reason: "Hafif kilosuyla yüksek tempolu koşuda sürpriz şansı taşıyor." },
    ],
    bets: [{ type: "GANYAN", combination: "2 Tek", confidence: 90 }, { type: "İKİLİ", combination: "2/5", confidence: 79 }],
  },
  {
    city: "İstanbul", race_no: 2, time: "14:30", status: "RUNNING",
    runners: [
      { horse_no: 4, horse_name: "DEMİR YÜREK", is_banko: false, is_surprise: false, confidence: 84, reason: "İdman pistinde 600/36.4 derecesiyle göze çarptı." },
      { horse_no: 1, horse_name: "MAVİ KARTAL", is_banko: false, is_surprise: false, confidence: 79, reason: "Kısa mesafede hızlı çıkış avantajına sahip." },
      { horse_no: 7, horse_name: "FIRTINA VADİSİ", is_banko: false, is_surprise: true, confidence: 66, reason: "Takı değişikliği sonrası toparlanma sinyali verdi." },
    ],
    bets: [{ type: "İKİLİ", combination: "4/1", confidence: 81 }, { type: "PLASE", combination: "7", confidence: 68 }],
  },
  {
    city: "İstanbul", race_no: 3, time: "15:00", status: "PENDING",
    runners: [
      { horse_no: 3, horse_name: "YILDIZ SULTAN", is_banko: true, is_surprise: false, confidence: 94, reason: "Gruptan belirgin kalite farkı ve jokey uyumuyla günün öne çıkan bankosu." },
      { horse_no: 6, horse_name: "BOĞAZİÇİ", is_banko: false, is_surprise: false, confidence: 74, reason: "Dış kulvardan etkili ataklarla ikincilik mücadelesinde güçlü." },
      { horse_no: 9, horse_name: "GECE YOLCUSU", is_banko: false, is_surprise: true, confidence: 58, reason: "Uzun aradan sonra yarış gördü, kuponlarda bomba adayı." },
    ],
    bets: [{ type: "GANYAN", combination: "3 Tek", confidence: 93 }, { type: "SIRALI İKİLİ", combination: "3/6", confidence: 76 }],
  },
  {
    city: "İstanbul", race_no: 4, time: "15:30", status: "PENDING",
    runners: [
      { horse_no: 1, horse_name: "ASİL BEY", is_banko: false, is_surprise: false, confidence: 82, reason: "Son iki koşusunu kazanarak formunun zirvesine çıktı." },
      { horse_no: 4, horse_name: "DORU FIRTINA", is_banko: false, is_surprise: false, confidence: 77, reason: "Aynı pistte en iyi dereceye sahip safkan." },
      { horse_no: 6, horse_name: "SESSİZ OK", is_banko: false, is_surprise: true, confidence: 69, reason: "Koşu hızlı giderse son 100 metrede fotoyu bulabilir." },
    ],
    bets: [{ type: "ÇİFTE", combination: "3/1-4", confidence: 80 }, { type: "ÜÇLÜ BAHİS", combination: "1/4/6", confidence: 67 }],
  },
  {
    city: "Ankara", race_no: 1, time: "16:00", status: "PENDING",
    runners: [
      { horse_no: 5, horse_name: "ANADOLU ATEŞİ", is_banko: true, is_surprise: false, confidence: 91, reason: "Kum pistte 4'te 3 birincilik oranı ile net favori." },
      { horse_no: 2, horse_name: "KIZIL ŞAHİN", is_banko: false, is_surprise: false, confidence: 75, reason: "Startla birlikte liderliği alıp direnç gösterebilir." },
    ],
    bets: [{ type: "GANYAN", combination: "5 Tek", confidence: 90 }, { type: "İKİLİ", combination: "5/2", confidence: 78 }],
  },
  {
    city: "Ankara", race_no: 2, time: "16:30", status: "PENDING",
    runners: [
      { horse_no: 3, horse_name: "BOZKIR RÜYASI", is_banko: false, is_surprise: false, confidence: 83, reason: "Mesafe uzadıkça performansı artıyor, son galobu çok rahat." },
      { horse_no: 7, horse_name: "ÇELİK KANAT", is_banko: false, is_surprise: true, confidence: 65, reason: "Agf oranı düşük kalacak gizli formda sürpriz safkan." },
      { horse_no: 1, horse_name: "BAŞKENT GÜLÜ", is_banko: false, is_surprise: false, confidence: 76, reason: "Kilosuna rağmen sınıf farkıyla her zaman söz sahibi." },
    ],
    bets: [{ type: "İKİLİ", combination: "3/1", confidence: 79 }, { type: "PLASE", combination: "7", confidence: 64 }],
  },
];

export const runAutonomousAgent = async (onLog: (log: AgentLog) => void): Promise<Race[]> => {
  const log = (msg: string, type: "info" | "success" | "warning" = "info") => {
    onLog({ id: nextLogId(), message: msg, timestamp: new Date().toLocaleTimeString("tr-TR"), type });
  };

  let apiKey = "";
  try {
    // @ts-ignore
    if (typeof import.meta !== "undefined" && import.meta.env) {
      // @ts-ignore
      apiKey = import.meta.env.VITE_API_KEY || import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.API_KEY || import.meta.env.REACT_APP_API_KEY || "";
    }
  } catch {}
  if (!apiKey && typeof process !== "undefined" && process.env) {
    apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.VITE_API_KEY || process.env.REACT_APP_API_KEY || "";
  }
  if (!apiKey) {
    throw new Error("API Anahtarı bulunamadı! Vercel'de 'GEMINI_API_KEY' veya 'VITE_API_KEY' ortam değişkenini tanımladığınızdan emin olun.");
  }

  const ai = new GoogleGenAI({ apiKey });
  try {
    log("Ajan başlatıldı. Gemini 2.5 Flash motoruna bağlanılıyor...", "info");
    const today = new Date();
    const dateStr = today.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
    const timeStr = today.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    log(`Tarih: ${dateStr}, Saat: ${timeStr}. Yarış programı ve kesin sonuçlar taranıyor...`, "warning");

    const prompt = `Sen uzman bir at yarışı analistisin. Tarih ve Saat: ${dateStr} ${timeStr}. Bugün Türkiye'de (TJK) koşulan yarışları analiz et. Saati henüz gelmemiş koşular için sonuç uydurma, status="PENDING" yap. Sadece resmi sonuçları açıklanmış koşular için status="FINISHED" ve actual_winner_no yaz. SADECE JSON dizisi döndür: [{"city":"İstanbul","race_no":1,"time":"13:30","status":"PENDING","runners":[{"horse_no":1,"horse_name":"ORNEK","is_banko":true,"is_surprise":false,"confidence":90,"reason":"Formda"}],"bets":[{"type":"İKİLİ","combination":"1/2","confidence":80}]}]`;

    log("Koşu saatleri ve sonuçlar kontrol ediliyor...", "warning");
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] },
    });

    log("Veriler işleniyor...", "info");
    let jsonText = response.text;
    if (!jsonText) throw new Error("Model boş yanıt döndürdü.");
    const startIndex = jsonText.indexOf("[");
    const endIndex = jsonText.lastIndexOf("]");
    if (startIndex !== -1 && endIndex !== -1) {
      jsonText = jsonText.substring(startIndex, endIndex + 1);
    } else {
      jsonText = jsonText.replace(/```json/g, "").replace(/```/g, "").trim();
    }

    let races: Race[];
    try {
      races = JSON.parse(jsonText);
    } catch {
      throw new Error("Veri formatı hatalı geldi. AI yanıtı JSON değildi.");
    }
    if (!Array.isArray(races)) throw new Error("Beklenen format gelmedi.");

    log("Veri doğrulama ve zaman senkronizasyonu yapılıyor...", "info");
    const nowCheck = new Date();
    races = races.map((race) => {
      try {
        const [hours, minutes] = race.time.split(":").map(Number);
        if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
          const raceDate = new Date(nowCheck);
          raceDate.setHours(hours, minutes, 0, 0);
          const toleranceTime = new Date(raceDate.getTime() + 5 * 60000);
          if (raceDate > nowCheck) {
            return { ...race, status: "PENDING", actual_winner_no: undefined, result_summary: undefined, success_rate: undefined };
          }
          if (toleranceTime > nowCheck && race.status === "FINISHED") {
            return { ...race, status: "RUNNING", actual_winner_no: undefined, result_summary: undefined, success_rate: undefined };
          }
        }
      } catch {}
      return race;
    });

    const sources: string[] = [];
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      response.candidates[0].groundingMetadata.groundingChunks.forEach((chunk) => {
        if (chunk.web?.uri) sources.push(chunk.web.uri);
      });
    }
    const uniqueSources = Array.from(new Set(sources));
    if (uniqueSources.length > 0) {
      races.forEach((race) => { race.sources = uniqueSources; });
    }

    const sortedRaces = races.sort((a, b) => a.city === b.city ? a.race_no - b.race_no : a.city.localeCompare(b.city, "tr"));
    saveCachedBulletin(sortedRaces);
    log(`Analiz tamamlandı. ${sortedRaces.length} koşu listelendi.`, "success");
    return sortedRaces;
  } catch (error: unknown) {
    const formatted = formatGeminiError(error);
    log(`HATA: ${formatted.title}`, "warning");
    throw error;
  }
};
