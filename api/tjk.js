export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');

  try {
    const nowTR = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const y = nowTR.getFullYear();
    const m = String(nowTR.getMonth() + 1).padStart(2, '0');
    const d = String(nowTR.getDate()).padStart(2, '0');
    const dateParam = (req.query && req.query.date) || `${y}${m}${d}`;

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
        meta: { source: host, cityCount: 0, message: 'Bugün için TJK programı bulunamadı.' },
      });
    }

    const trCities = rawCities.filter((c) => {
      const yer = String(c.YER || c.AD || c.KEY || '').toLowerCase();
      return !yer.includes('abd') && !yer.includes('fransa') && !yer.includes('ingiltere') && !yer.includes('g.afrika') && !yer.includes('avustralya');
    });
    const targetCities = (trCities.length > 0 ? trCities : rawCities).slice(0, 4);

    const parseFormScore = (son6) => {
      if (!son6) return 0;
      const chars = String(son6).replace(/[^0-9]/g, '').split('').slice(-6);
      if (chars.length === 0) return 0;
      let score = 0;
      chars.forEach((ch, idx) => {
        const pos = Number(ch);
        const weight = 0.6 + (idx / Math.max(1, chars.length)) * 0.8;
        if (pos === 1) score += 22 * weight;
        else if (pos === 2) score += 15 * weight;
        else if (pos === 3) score += 10 * weight;
        else if (pos === 4) score += 6 * weight;
        else if (pos === 5) score += 3 * weight;
      });
      return Math.min(45, score / 2.2);
    };

    const pick = (obj, keys) => {
      if (!obj || typeof obj !== 'object') return undefined;
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
      }
      return undefined;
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

      list.forEach((raceRaw, idx) => {
        const raceNo = Number(pick(raceRaw, ['NO', 'no', 'RACENO']) || idx + 1);
        const time = String(pick(raceRaw, ['SAAT', 'saat', 'TIME']) || '00:00').slice(0, 5);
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
        } else {
          const [hh, mm] = time.split(':').map(Number);
          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
            const raceMins = hh * 60 + mm;
            const nowMins = nowTR.getHours() * 60 + nowTR.getMinutes();
            if (nowMins >= raceMins && nowMins <= raceMins + 20) status = 'RUNNING';
          }
        }

        const activeRunners = rawRunners.filter((hr) => {
          const kosmaz = pick(hr, ['KOSMAZ', 'kosmaz', 'K']);
          return kosmaz !== true && kosmaz !== '1' && kosmaz !== 1;
        });

        const hps = activeRunners.map((hr) => Number(pick(hr, ['HANDIKAP', 'handikap', 'HP', 'hp']) || 0));
        const maxHp = Math.max(1, ...hps);

        const scored = activeRunners.map((hr, hIdx) => {
          const horseNo = Number(pick(hr, ['NO', 'no', 'ATNO', 'atno']) || hIdx + 1);
          const horseName = String(pick(hr, ['AD', 'ad', 'ATADI', 'atadi']) || `At #${horseNo}`);
          const hp = Number(pick(hr, ['HANDIKAP', 'handikap', 'HP', 'hp']) || 0);
          const son6 = String(pick(hr, ['SON6', 'son6', 'FORM', 'form']) || '');
          const kgs = Number(pick(hr, ['KGS', 'kgs']) || 0);
          const agfRaw = String(pick(hr, ['AGF', 'agf', 'AGF1', 'agf1']) || '').replace('%', '').replace(',', '.');
          const agf = parseFloat(agfRaw) || 0;
          const jockey = String(pick(hr, ['JOKEYADI', 'jokeyadi', 'JOKEY', 'jokey']) || '');

          const formScore = parseFormScore(son6);
          const hpScore = hp > 0 ? (hp / maxHp) * 32 : 12;
          const agfScore = agf > 0 ? Math.min(35, agf * 0.85) : 0;
          const kgsScore = kgs > 0 && kgs <= 35 ? 10 : kgs > 90 ? -6 : 4;
          const rawScore = 25 + formScore + hpScore + agfScore + kgsScore;

          const reasonParts = [];
          if (agf > 0) reasonParts.push(`AGF %${agf.toFixed(1)}`);
          if (hp > 0) reasonParts.push(`HP ${hp}`);
          if (son6) reasonParts.push(`Son6: ${son6}`);
          if (kgs > 0) reasonParts.push(`KGS ${kgs}`);
          if (jockey) reasonParts.push(`Jokey: ${jockey}`);

          return {
            horse_no: horseNo,
            horse_name: horseName,
            rawScore,
            agf,
            reason: reasonParts.length > 0 ? reasonParts.join(' · ') : 'TJK resmi bülten verisi',
          };
        });

        scored.sort((a, b) => b.rawScore - a.rawScore);
        const topScore = scored[0] ? scored[0].rawScore : 100;
        const secondScore = scored[1] ? scored[1].rawScore : 0;
        const margin = topScore - secondScore;

        const runners = scored.slice(0, 5).map((item, rank) => {
          const confidence = Math.max(45, Math.min(96, Math.round(52 + (item.rawScore / Math.max(1, topScore)) * 40 - rank * 5)));
          const is_banko = rank === 0 && (margin >= 9 || confidence >= 88);
          const is_surprise = rank >= 2 && (item.agf === 0 || item.agf < 12) && confidence >= 58;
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
        const bets = [];
        if (top1) bets.push({ type: 'GANYAN', combination: `${top1.horse_no}${top1.is_banko ? ' Tek' : ''}`, confidence: top1.confidence });
        if (top1 && top2) bets.push({ type: 'İKİLİ', combination: `${top1.horse_no}/${top2.horse_no}`, confidence: Math.round((top1.confidence + top2.confidence) / 2) });
        if (top1 && top2 && top3) bets.push({ type: 'ÜÇLÜ BAHİS', combination: `${top1.horse_no}/${top2.horse_no}/${top3.horse_no}`, confidence: Math.round((top1.confidence + top2.confidence + top3.confidence) / 3) });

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
        source: `${host} (Resmi Canlı TJK Verisi)`,
        cityCount: targetCities.length,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error: err && err.message ? err.message : 'TJK verisi alınırken sunucu hatası oluştu.',
    });
  }
}
