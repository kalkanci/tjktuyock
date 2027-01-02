export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  

  try {
    const nowTR = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const y = nowTR.getFullYear();
    const m = String(nowTR.getMonth() + 1).padStart(2, '0');
    const d = String(nowTR.getDate()).padStart(2, '0');
    const todayTR = `${y}${m}${d}`;
    const dateParam = (req.query && req.query.date) || todayTR;
    const isFresh = Boolean(req.query && (req.query._t || req.query.fresh));
    const cacheControl = isFresh ? 'no-store, max-age=0' : dateParam < todayTR ? 's-maxage=1800, stale-while-revalidate=3600' : 's-maxage=20, stale-while-revalidate=40';
    res.setHeader('Cache-Control', cacheControl);

    const host = ['ebayi', 'tjk', 'org'].join('.');
    const origin = `https://${host}`;
    const base = `${origin}/s/d`;

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Referer': `${origin}/`,
    };

    const fetchJson = async (url) => {
      const r = await fetch(url, { headers });
      if (!r.ok) return null;
      return r.json();
    };

    const [progCities, resCities] = await Promise.all([
      fetchJson(`${base}/program/${dateParam}/yarislar.json`),
      fetchJson(`${base}/sonuclar/${dateParam}/yarislar.json`),
    ]);

    const rawCities = Array.isArray(progCities) && progCities.length > 0
      ? progCities
      : Array.isArray(resCities) ? resCities : [];

    if (rawCities.length === 0) {
      return res.status(200).json({
        date: dateParam,
        races: [],
        meta: { source: host, cityCount: 0, message: 'Bu tarih için TJK programı bulunamadı.' },
      });
    }

    // Karma bülteni aynı günün tekrar koşularını içerdiği için hariç tutulur
    const cleanCities = rawCities.filter((c) => {
      const yer = String(c.YER || c.AD || c.KEY || '').toLowerCase();
      return !yer.includes('karma');
    });

    const trCities = cleanCities.filter((c) => {
      const yer = String(c.YER || c.AD || c.KEY || '').toLowerCase();
      return !yer.includes('abd') && !yer.includes('fransa') && !yer.includes('ingiltere') && !yer.includes('g.afrika') && !yer.includes('avustralya');
    });
    const targetCities = (trCities.length > 0 ? trCities : cleanCities).slice(0, 4);

    const pick = (obj, keys) => {
      if (!obj || typeof obj !== 'object') return undefined;
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
      }
      return undefined;
    };

    const normalizeSurface = (rawSurface) => {
      const s = String(rawSurface || '').toLocaleUpperCase('tr');
      if (s.includes('ÇİM') || s.includes('CIM') || s === 'C') return 'C';
      if (s.includes('SENT') || s === 'S') return 'S';
      if (s.includes('KUM') || s === 'K') return 'K';
      return '';
    };

    const parseSurfaceFormScore = (son6, targetSurface) => {
      if (!son6) return { norm: 0, surfaceMatches: 0 };
      const str = String(son6).toUpperCase().trim();
      const tokens = [];
      let currentSurf = '';
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        if (ch === 'C' || ch === 'K' || ch === 'S') {
          currentSurf = ch;
        } else if (ch >= '0' && ch <= '9') {
          tokens.push({ surf: currentSurf, pos: Number(ch) });
          currentSurf = '';
        }
      }
      const recent = tokens.slice(-6);
      if (recent.length === 0) return { norm: 0, surfaceMatches: 0 };

      let score = 0;
      let surfaceMatches = 0;
      recent.forEach((tk, idx) => {
        const recencyWeight = 0.55 + (idx / Math.max(1, recent.length - 1 || 1)) * 1.1;
        let surfMult = 1.0;
        if (targetSurface && tk.surf) {
          if (tk.surf === targetSurface) {
            surfMult = 1.3;
            surfaceMatches++;
          } else {
            surfMult = 0.72;
          }
        }
        let basePts = 0;
        if (tk.pos === 1) basePts = 24;
        else if (tk.pos === 2) basePts = 16;
        else if (tk.pos === 3) basePts = 11;
        else if (tk.pos === 4) basePts = 6;
        else if (tk.pos === 5) basePts = 3;
        else if (tk.pos === 0 || tk.pos >= 8) basePts = -3;

        score += basePts * recencyWeight * surfMult;
      });

      const lastToken = recent[recent.length - 1];
      if (lastToken && (lastToken.pos === 1 || lastToken.pos === 2)) score += 6;

      // 0..1 arası normalize edilmiş form skoru
      return {
        norm: Math.max(0, Math.min(1, score / 105)),
        surfaceMatches,
      };
    };

    const ELITE_JOCKEYS = new Map([
      ['AYHAN KURŞUN', 1.0],
      ['ÖZCAN YILDIRIM', 1.0],
      ['GÖKHAN KOCAKAYA', 1.0],
      ['HALİS KARATAŞ', 0.92],
      ['VEDAT ABİŞ', 0.92],
      ['AKIN SÖZEN', 0.85],
      ['AHMET ÇELİK', 0.85],
      ['MÜSLÜM ÇELİK', 0.85],
      ['MEHMET KAYA', 0.78],
      ['HİŞMAN ÇİZİK', 0.78],
      ['MUSTAFA ÇİÇEK', 0.72],
      ['MEHMET SALİH ÇELİK', 0.72],
      ['NEVZAT AVCİ', 0.72],
      ['FURKAN YÜKSEL', 0.72],
      ['FERİT YARDIMCI', 0.72],
      ['MEHMET AKYAVUZ', 0.72],
      ['ERCAN ÇANKAYA', 0.65],
      ['NİZAMETTİN DEMİR', 0.65],
      ['SAADETTİN BOYRAZ', 0.65],
      ['TOLGA YILDIZ', 0.65],
    ]);

    const parseNum = (val) => {
      if (val === undefined || val === null || val === '') return 0;
      const cleaned = String(val).replace('%', '').replace(',', '.').trim();
      const n = parseFloat(cleaned);
      return Number.isFinite(n) ? n : 0;
    };

    const allRaces = [];

    for (const cityObj of targetCities) {
      const key = cityObj.KEY || cityObj.key;
      const cityName = cityObj.YER || cityObj.AD || key;
      if (!key) continue;

      const [progData, resData] = await Promise.all([
        fetchJson(`${base}/program/${dateParam}/full/${key}.json`),
        fetchJson(`${base}/sonuclar/${dateParam}/full/${key}.json`),
      ]);

      const progRaces = (progData && (progData.kosular || progData.KOSULAR)) || [];
      const resRaces = (resData && (resData.kosular || resData.KOSULAR)) || [];
      const resByNo = new Map();
      resRaces.forEach((rr) => {
        const rNo = Number(pick(rr, ['NO', 'no', 'KOD', 'kod', 'RACENO']) || 0);
        if (rNo) resByNo.set(rNo, rr);
      });

      const list = progRaces.length > 0 ? progRaces : resRaces;

      const jockeyRideCounts = new Map();
      list.forEach((rr) => {
        const arr = rr.atlar || rr.ATLAR || [];
        arr.forEach((hr) => {
          const jk = String(pick(hr, ['JOKEYADI', 'jokeyadi', 'JOKEY', 'jokey']) || '')
            .trim()
            .toLocaleUpperCase('tr');
          if (jk) jockeyRideCounts.set(jk, (jockeyRideCounts.get(jk) || 0) + 1);
        });
      });
      const maxJockeyRides = Math.max(1, ...Array.from(jockeyRideCounts.values()));

      list.forEach((raceRaw, idx) => {
        const raceNo = Number(pick(raceRaw, ['NO', 'no', 'RACENO']) || idx + 1);
        const time = String(pick(raceRaw, ['SAAT', 'saat', 'TIME']) || '00:00').slice(0, 5);
        const targetSurface = normalizeSurface(
          pick(raceRaw, ['PIST', 'pist', 'PISTADI', 'pistadi', 'PIST_TURU'])
        );
        const resMatch = resByNo.get(raceNo);

        const rawRunners = raceRaw.atlar || raceRaw.ATLAR || (resMatch && (resMatch.atlar || resMatch.ATLAR)) || [];
        const resRunners = (resMatch && (resMatch.atlar || resMatch.ATLAR)) || [];

        let winnerNo;
        let winnerName;
        for (const hr of resRunners) {
          const s = Number(pick(hr, ['SONUC', 'sonuc', 'SIRA', 'sira']));
          if (s === 1) {
            winnerNo = Number(pick(hr, ['NO', 'no', 'ATNO', 'atno']));
            winnerName = String(pick(hr, ['AD', 'ad', 'ATADI', 'atadi']) || '');
            break;
          }
        }

        const isFinished = winnerNo !== undefined && !Number.isNaN(winnerNo);

        let status = 'PENDING';
        if (isFinished) {
          status = 'FINISHED';
        } else if (dateParam === todayTR) {
          const [hh, mm] = time.split(':').map(Number);
          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
            const raceMins = hh * 60 + mm;
            const nowMins = nowTR.getHours() * 60 + nowTR.getMinutes();
            if (nowMins >= raceMins) status = 'RUNNING';
          }
        }

        const activeRunners = rawRunners.filter((hr) => {
          const kosmaz = pick(hr, ['KOSMAZ', 'kosmaz', 'K']);
          return kosmaz !== true && kosmaz !== '1' && kosmaz !== 1;
        });

        const hps = activeRunners.map((hr) => parseNum(pick(hr, ['HANDIKAP', 'handikap', 'HP', 'hp'])));
        const maxHp = Math.max(1, ...hps);
        const s20s = activeRunners.map((hr) => parseNum(pick(hr, ['S20', 's20'])));
        const maxS20 = Math.max(1, ...s20s);
        const agfs = activeRunners.map((hr) =>
          Math.max(
            parseNum(pick(hr, ['AGF', 'agf'])),
            parseNum(pick(hr, ['AGF1', 'agf1'])),
            parseNum(pick(hr, ['AGF2', 'agf2']))
          )
        );
       const parseTimeSec = (str) => { if (!str) return null; const p = String(str).trim().replace(',', '.').split('.'); if (p.length === 3) { const a = Number(p[0]), b = Number(p[1]), c = Number(p[2]); if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c)) return a * 60 + b + c / 100; } if (p.length === 2) { const b = Number(p[0]), c = Number(p[1]); if (Number.isFinite(b) && Number.isFinite(c)) return b + c / 100; } const n = parseFloat(String(str).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; }; const parseSon6WinRate = (str) => { if (!str) return null; const d = String(str).replace(/[^0-9]/g, ''); if (!d.length) return null; let w = 0; for (let i = 0; i < d.length; i++) if (d[i] === '1') w++; return w / d.length; }; const computeZScores = (arr) => { const v = arr.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); if (!v.length) return arr.map(() => 0); const mean = v.reduce((a, b) => a + b, 0) / v.length; const std = Math.sqrt(v.reduce((a, b) => a + (b - mean) * (b - mean), 0) / v.length); if (!std || !Number.isFinite(std)) return arr.map(() => 0); return arr.map((x) => (x === null || x === undefined || !Number.isFinite(x)) ? 0 : Math.max(-3, Math.min(3, (x - mean) / std))); };
        const maxAgf = Math.max(0, ...agfs); const benterN = activeRunners.length; const benterGanyans = activeRunners.map((hr) => { const raw = pick(hr, ['GANYAN', 'ganyan']); const val = raw !== undefined && raw !== null ? parseFloat(String(raw).replace(',', '.')) : 0; return Number.isFinite(val) && val > 0 ? val : 0; }); const agfSum = agfs.reduce((a, b) => a + (b > 0 ? b : 0), 0); const invGans = benterGanyans.map((g) => (g > 1 ? 1 / g : 0)); const ganSum = invGans.reduce((a, b) => a + b, 0); const hasAgf = agfSum > 10; const hasGan = ganSum > 0.2; const zS20 = computeZScores(activeRunners.map((hr) => parseNum(pick(hr, ['SON20', 'son20', 'S20', 's20'])))); const zInnerDraw = computeZScores(activeRunners.map((hr) => { const v = Number(pick(hr, ['START', 'start'])); return Number.isFinite(v) && v > 0 ? v : null; })).map((z) => -z); const zClassWeight = computeZScores(activeRunners.map((hr) => { const k = parseNum(pick(hr, ['KILO', 'kilo'])); const fk = parseNum(pick(hr, ['FAZLAKILO', 'fazlakilo'])); const ind = parseNum(pick(hr, ['APRANTIKILOINDIRIMI', 'aprantikiloindirimi'])); const tot = k + fk - ind; return tot > 0 ? tot : null; })); const zSon6Win = computeZScores(activeRunners.map((hr) => parseSon6WinRate(pick(hr, ['SON6', 'son6', 'FORM', 'form'])))); const zSpeed = computeZScores(activeRunners.map((hr) => { const t = parseTimeSec(pick(hr, ['ENIYIDERECE', 'eniyiderece'])); return t !== null ? -t : null; })); const benterU = activeRunners.map((hr, i) => { const agf = agfs[i] || 0; const p_agf = hasAgf ? (agf + 0.5) / (agfSum + 0.5 * benterN) : 1 / Math.max(1, benterN); const p_gan = hasGan ? (invGans[i] + 0.01) / (ganSum + 0.01 * benterN) : 1 / Math.max(1, benterN); let marketU = 0; if (hasAgf && hasGan) marketU = 0.75 * Math.log(Math.max(p_agf, 1e-4)) + 0.25 * Math.log(Math.max(p_gan, 1e-4)); else if (hasAgf) marketU = Math.log(Math.max(p_agf, 1e-4)); else if (hasGan) marketU = Math.log(Math.max(p_gan, 1e-4)); const jk = String(pick(hr, ['JOKEYADI', 'jokeyadi', 'JOKEY', 'jokey']) || '').trim().toLocaleUpperCase('tr'); const isEliteJockey = ELITE_JOCKEYS.has(jk); const aprantiFlg = Boolean(pick(hr, ['APRANTIFLG', 'aprantiflg'])); const fundU = 0.050 * zS20[i] + 0.060 * zInnerDraw[i] + 0.060 * zClassWeight[i] + 0.030 * zSon6Win[i] + 0.050 * zSpeed[i] + (isEliteJockey ? 0.060 : 0) - (aprantiFlg ? 0.040 : 0); return marketU + (hasAgf || hasGan ? fundU : fundU * 4); }); const maxU = Math.max(...benterU, 0); const expU = benterU.map((u) => Math.exp(u - maxU)); const sumExp = expU.reduce((a, b) => a + b, 0) || 1; const benterProbs = expU.map((e) => e / sumExp);
        const hasAnyAgf = maxAgf > 0;

        const scored = activeRunners.map((hr, hIdx) => {
          const horseNo = Number(pick(hr, ['NO', 'no', 'ATNO', 'atno']) || hIdx + 1);
          const horseName = String(pick(hr, ['AD', 'ad', 'ATADI', 'atadi']) || `At #${horseNo}`);
          const hp = parseNum(pick(hr, ['HANDIKAP', 'handikap', 'HP', 'hp']));
          const s20 = parseNum(pick(hr, ['S20', 's20']));
          const son6 = String(pick(hr, ['SON6', 'son6', 'FORM', 'form']) || '');
          const kgs = parseNum(pick(hr, ['KGS', 'kgs']));
          const agf = agfs[hIdx] || 0;
          const jockey = String(pick(hr, ['JOKEYADI', 'jokeyadi', 'JOKEY', 'jokey']) || '').trim();
          const jockeyKey = jockey.toLocaleUpperCase('tr');

          const formRes = parseSurfaceFormScore(son6, targetSurface);
          const hpNorm = hp > 0 ? hp / maxHp : 0.35;
          const s20Norm = s20 > 0 ? s20 / maxS20 : 0;

          const eliteNorm = ELITE_JOCKEYS.get(jockeyKey) || 0;
          const rides = jockeyRideCounts.get(jockeyKey) || 0;
          const activityNorm = rides > 1 ? rides / maxJockeyRides : 0;
          const jockeyNorm = Math.min(1, eliteNorm > 0 ? eliteNorm * 0.75 + activityNorm * 0.25 : activityNorm * 0.6);

          let kgsNorm = 0.2;
          if (kgs >= 7 && kgs <= 28) kgsNorm = 1.0;
          else if (kgs > 28 && kgs <= 45) kgsNorm = 0.65;
          else if (kgs > 0 && kgs < 7) kgsNorm = 0.3;
          else if (kgs > 45 && kgs <= 90) kgsNorm = 0.1;
          else if (kgs > 90) kgsNorm = -0.8;

          let rawScore = 0;
          if (hasAnyAgf) {
            // Model v3: AGF piyasa sinyali ana eksen (max 68), form/HP/S20/jokey/KGS dengeli ayrıştırıcı (max ~35)
            const agfRel = agf / maxAgf;
            const agfScore = agf > 0 ? Math.min(42, Math.sqrt(agf) * 6.8) + agfRel * 26 : 0;
            const formScore = formRes.norm * 14;
            const hpScore = hpNorm * 8;
            const s20Score = s20Norm * 5;
            const jockeyScore = jockeyNorm * 6;
            const kgsScore = kgsNorm * 4;
            rawScore = 10 + agfScore + formScore + hpScore + s20Score + jockeyScore + kgsScore;
          } else {
            // AGF henüz açıklanmadıysa pist uyumlu form + HP + S20 + jokey + KGS
            rawScore =
              15 +
              formRes.norm * 42 +
              hpNorm * 28 +
              s20Norm * 14 +
              jockeyNorm * 15 +
              kgsNorm * 8;
          }
          const prob = benterProbs[hIdx] || (1 / Math.max(1, benterN)); const ganyan = benterGanyans[hIdx] || 0; const start = Number(pick(hr, ['START', 'start'])) || 0; rawScore = prob;
          const reasonParts = [];
          if (agf > 0) reasonParts.push(`AGF %${agf.toFixed(1)}`);
          if (hp > 0) reasonParts.push(`HP ${hp}`);
          if (s20 > 0) reasonParts.push(`S20 ${s20}`);
          if (formRes.surfaceMatches > 0 && targetSurface) {
            const surfLabel = targetSurface === 'C' ? 'Çim' : targetSurface === 'S' ? 'Sentetik' : 'Kum';
            reasonParts.push(`${surfLabel} pist uyumlu`);
          }
          if (son6) reasonParts.push(`Son6: ${son6}`);
          if (kgs > 0) reasonParts.push(`KGS ${kgs}`);
          if (jockey) reasonParts.push(`Jokey: ${jockey}`); if (ganyan > 0) reasonParts.push(`Ganyan ${ganyan}`); if (start > 0) reasonParts.push(`Start ${start}`);

          return {
            horse_no: horseNo,
            horse_name: horseName,
            rawScore,
            agf,
      hasFormData: hp > 0 || s20 > 0,
            reason: reasonParts.length > 0 ? reasonParts.join(' · ') : 'TJK resmi bülten verisi',
          };
        });

        scored.sort((a, b) => b.rawScore - a.rawScore);
        const topScore = scored[0] ? scored[0].rawScore : 100;
        const secondScore = scored[1] ? scored[1].rawScore : 0;
        const margin = topScore - secondScore;

        const runners = scored.slice(0, 5).map((item, rank) => {
          const dominanceBonus =
            rank === 0
              ? Math.min(
                  19,
                  Math.round(
                    margin * 0.65 + (item.agf >= 35 ? (item.agf - 30) * 0.35 : 0)
                  )
                )
              : 0;
          const baseConf =
            rank === 0
              ? 74 + dominanceBonus
              : Math.round(
                  46 + (item.rawScore / Math.max(1, topScore)) * 38 - rank * 4
                );
          const confidence = Math.min(95, Math.max(45, Math.round(50 + item.rawScore * 115)));
          const is_banko = rank === 0 && item.hasFormData && ((topScore >= 0.48 && (topScore - secondScore) >= 0.20) || (item.agf >= 45 && (topScore - secondScore) >= 0.20));
          const is_surprise =
            rank >= 2 && (item.agf === 0 || item.agf < 12) && confidence >= 58;
          return {
            horse_no: item.horse_no,
            horse_name: item.horse_name,
            is_banko,
            is_surprise,
            confidence,
            reason: item.reason,
          };
        });

        const top1 = runners[0];
        const top2 = runners[1];
        const top3 = runners[2];
        const top4 = runners[3];
        const bets = [];
        if (top1) bets.push({ type: 'GANYAN', combination: `${top1.horse_no}${top1.is_banko ? ' Tek' : ''}`, confidence: top1.confidence });
        if (top1 && top2) bets.push({ type: 'PLASE', combination: `${top1.horse_no} / ${top2.horse_no}`, confidence: Math.min(95, Math.round((top1.confidence + top2.confidence) / 2) + 4) });
        if (top1 && top2) bets.push({ type: 'İKİLİ', combination: `${top1.horse_no}/${top2.horse_no}`, confidence: Math.round((top1.confidence + top2.confidence) / 2) });
        if (top1 && top2) bets.push({ type: 'SIRALI İKİLİ', combination: `${top1.horse_no} → ${top2.horse_no}`, confidence: Math.max(45, Math.round((top1.confidence + top2.confidence) / 2) - 5) });
        if (top1 && top2 && top3) bets.push({ type: 'PLASE İKİLİ', combination: `${top1.horse_no}/${top2.horse_no}/${top3.horse_no}`, confidence: Math.min(94, Math.round((top1.confidence + top2.confidence + top3.confidence) / 3) + 5) });
        if (top1 && top2 && top3) bets.push({ type: 'ÜÇLÜ BAHİS', combination: `${top1.horse_no}/${top2.horse_no}/${top3.horse_no}`, confidence: Math.round((top1.confidence + top2.confidence + top3.confidence) / 3) });
        if (top1 && top2 && top3 && top4) bets.push({ type: 'TABELA BAHİS', combination: `${top1.horse_no}/${top2.horse_no}/${top3.horse_no}/${top4.horse_no}`, confidence: Math.max(45, Math.round((top1.confidence + top2.confidence + top3.confidence + top4.confidence) / 4)) });

        let success_rate;
        if (isFinished) {
          if (top1 && top1.horse_no === winnerNo) success_rate = 'HIT';
          else if (runners.slice(0, 3).some((r) => r.horse_no === winnerNo)) success_rate = 'CLOSE';
          else success_rate = 'MISS';
        }

        allRaces.push({
          city: cityName,
          race_no: raceNo,
          time,
          status,
          runners,
          actual_winner_no: winnerNo,
          result_summary: isFinished ? `${winnerNo} numaralı ${winnerName || 'safkan'} kazandı.` : undefined,
          success_rate,
          bets,
          sources: [`${base}/program/${dateParam}/full/${key}.json`],
        });
      });
    }

    // Aynı şehirdeki ardışık koşular için ÇİFTE bahis önerisi ekle
    for (let i = 0; i < allRaces.length - 1; i++) {
      const currRace = allRaces[i];
      const nextRace = allRaces[i + 1];
      if (currRace.city === nextRace.city && nextRace.race_no === currRace.race_no + 1) {
        const currTop = currRace.runners && currRace.runners[0];
        const nextTop = nextRace.runners && nextRace.runners[0];
        if (currTop && nextTop) {
          currRace.bets.push({
            type: 'ÇİFTE',
            combination: `${currTop.horse_no} / ${nextTop.horse_no} (${currRace.race_no}-${nextRace.race_no}. Koşu)`,
            confidence: Math.round((currTop.confidence + nextTop.confidence) / 2),
          });
        }
      }
    }

    const finished = allRaces.filter((r) => r.status === 'FINISHED');
    const hits = finished.filter((r) => r.success_rate === 'HIT').length;
    const close = finished.filter((r) => r.success_rate === 'CLOSE').length;

    return res.status(200).json({
      date: dateParam,
      races: allRaces,
      accuracy: {
        finished: finished.length,
        hits,
        close,
        hitRate: finished.length > 0 ? Math.round((hits / finished.length) * 100) : null,
      },
      meta: {
        source: `${host} (Resmi Canlı TJK Verisi · Benter v4.5)`,
        cityCount: targetCities.length,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error: err && err.message ? err.message : 'TJK verisi alınırken sunucu hatası oluştu.',
    });
  }
}
