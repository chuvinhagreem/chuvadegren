const API_BASE = 'https://api.api-futebol.com.br/v1';

async function proxyFetch(path) {
  const API_KEY = process.env.API_FOOTBALL_KEY;
  if (!API_KEY) throw new Error('Missing API_FOOTBALL_KEY env var');
  const url = `${API_BASE}${path}`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${API_KEY}` } });
  const text = await r.text();
  try { return { status: r.status, json: JSON.parse(text) }; } catch (e) { return { status: r.status, json: text }; }
}

function tryGet(obj, paths) {
  for (const p of paths) {
    let cur = obj;
    let ok = true;
    for (const seg of p) {
      if (cur == null) { ok = false; break; }
      cur = cur[seg];
    }
    if (ok && (typeof cur === 'number' || typeof cur === 'string')) {
      const n = Number(cur);
      if (!Number.isNaN(n)) return n;
    }
  }
  return null;
}

export default async function handler(req, res) {
  try {
    const { action } = req.query;

    if (action === 'fixtures') {
      const date = req.query.date || new Date().toISOString().slice(0, 10);
      const { status, json } = await proxyFetch(`/partidas?data=${date}`);
      return res.status(status).json(json);
    }

    if (action === 'match') {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id is required' });
      const { status, json } = await proxyFetch(`/partidas/${id}`);
      return res.status(status).json(json);
    }

    if (action === 'team-stats') {
      const team_id = req.query.team_id;
      const last = parseInt(req.query.last || '5', 10);
      if (!team_id) return res.status(400).json({ error: 'team_id is required' });

      const { status, json } = await proxyFetch(`/times/${team_id}/partidas/anteriores`);
      if (status !== 200) return res.status(status).json(json);

      const partidas = Array.isArray(json.data) ? json.data.slice(0, last) : [];

      let games = 0, sumGoalsFor = 0, sumGoalsAgainst = 0, sumYellow = 0, sumRed = 0, sumCorners = 0;

      partidas.forEach(p => {
        const isHome = p.time_mandante_id == team_id || (p.mandante && p.mandante.time_id == team_id);

        const goalsHome = tryGet(p, [['placar','gols_mandante'], ['placar_mandante']]);
        const goalsAway = tryGet(p, [['placar','gols_visitante'], ['placar_visitante']]);

        let goalsFor = null, goalsAgainst = null;
        if (goalsHome != null && goalsAway != null) {
          if (isHome) { goalsFor = goalsHome; goalsAgainst = goalsAway; }
          else { goalsFor = goalsAway; goalsAgainst = goalsHome; }
        }

        const yellow = tryGet(p, [['cartoes_amarelos'], ['amarelos']]);
        const red = tryGet(p, [['cartoes_vermelhos'], ['vermelhos']]);
        const cornersHome = tryGet(p, [['escanteios_mandante']]);
        const cornersAway = tryGet(p, [['escanteios_visitante']]);

        let cornersFor = null;
        if (cornersHome != null && cornersAway != null) cornersFor = isHome ? cornersHome : cornersAway;

        if (goalsFor != null && goalsAgainst != null) { sumGoalsFor += goalsFor; sumGoalsAgainst += goalsAgainst; }
        if (yellow != null) sumYellow += yellow;
        if (red != null) sumRed += red;
        if (cornersFor != null) sumCorners += cornersFor;
        if (goalsFor != null || yellow != null || cornersFor != null) games++;
      });

      const stats = {
        games,
        avg_goals_for: games ? Number((sumGoalsFor / games).toFixed(2)) : null,
        avg_goals_against: games ? Number((sumGoalsAgainst / games).toFixed(2)) : null,
        avg_yellow_cards: games ? Number((sumYellow / games).toFixed(2)) : null,
        avg_red_cards: games ? Number((sumRed / games).toFixed(2)) : null,
        avg_corners: games ? Number((sumCorners / games).toFixed(2)) : null,
        raw_counted_matches: partidas.length
      };

      return res.status(200).json(stats);
    }

    return res.status(400).json({ error: 'action invalid. use fixtures|match|team-stats' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}