export default async function handler(req, res) {
  const { provider = 'api-football', date } = req.query

  if (!date) {
    res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' })
    return
  }

  try {
    if (provider === 'api-football') {
      const key = process.env.API_FOOTBALL_KEY || ''
      if (!key) return res.status(400).json({ error: 'Missing API_FOOTBALL_KEY on server' })
      const r = await fetch(`https://v3.football.api-sports.io/fixtures?date=${encodeURIComponent(date)}`, {
        headers: { 'x-apisports-key': key }
      })
      const j = await r.json()
      const out = (j.response || []).map(item => ({
        id: item.fixture.id,
        date: item.fixture.date,
        status: item.fixture.status.short,
        league: item.league.name,
        home: item.teams.home.name,
        away: item.teams.away.name,
        raw: item
      }))
      return res.status(200).json(out)
    }

    if (provider === 'football-data') {
      const key = process.env.FOOTBALL_DATA_KEY || ''
      if (!key) return res.status(400).json({ error: 'Missing FOOTBALL_DATA_KEY on server' })
      const r = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${date}&dateTo=${date}`, {
        headers: { 'X-Auth-Token': key }
      })
      const j = await r.json()
      const out = (j.matches || []).map(m => ({
        id: m.id,
        date: m.utcDate,
        status: m.status,
        league: m.competition?.name,
        home: m.homeTeam?.name,
        away: m.awayTeam?.name,
        raw: m
      }))
      return res.status(200).json(out)
    }

    if (provider === 'thesportsdb') {
      const r = await fetch(`https://www.thesportsdb.com/api/v1/json/1/eventsday.php?d=${date}`)
      const j = await r.json()
      if (!j || !j.events) return res.status(200).json([])
      const out = j.events.map(e => ({
        id: e.idEvent,
        date: (e.dateEvent || '') + 'T' + (e.strTime || '00:00:00'),
        status: 'SCHEDULED',
        league: e.strLeague,
        home: e.strHomeTeam,
        away: e.strAwayTeam,
        raw: e
      }))
      return res.status(200).json(out)
    }

    return res.status(400).json({ error: 'Unknown provider' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: String(err) })
  }
}
