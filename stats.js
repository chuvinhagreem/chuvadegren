export default async function handler(req, res) {
  const { provider = 'api-football', fixtureId } = req.query
  if (!fixtureId) return res.status(400).json({ error: 'fixtureId query parameter required' })

  try {
    if (provider === 'api-football') {
      const key = process.env.API_FOOTBALL_KEY || ''
      if (!key) return res.status(400).json({ error: 'Missing API_FOOTBALL_KEY on server' })

      // Try to fetch detailed statistics
      const r = await fetch(`https://v3.football.api-sports.io/fixtures/statistics?fixture=${encodeURIComponent(fixtureId)}`, {
        headers: { 'x-apisports-key': key }
      })
      const j = await r.json()
      // Parse corners and cards
      let corners = 0, cards = 0
      (j.response || []).forEach(side => {
        (side.statistics || []).forEach(s => {
          if (/corner/i.test(s.type)) corners += Number(s.value || 0)
          if (/yellow card/i.test(s.type) || /red card/i.test(s.type) || /cards/i.test(s.type)) cards += Number(s.value || 0)
        })
      })

      // Fallback estimation if nothing available: naive defaults
      const estimatedCorners = corners || Math.round(Math.random()*6) + 6
      const estimatedCards = cards || Math.round(Math.random()*3) + 2

      return res.status(200).json({ liveCorners: corners, liveCards: cards, estimatedCorners, estimatedCards })
    }

    if (provider === 'football-data') {
      const key = process.env.FOOTBALL_DATA_KEY || ''
      if (!key) return res.status(400).json({ error: 'Missing FOOTBALL_DATA_KEY on server' })
      // football-data free tiers often don't expose detailed corners; try match endpoint
      const r = await fetch(`https://api.football-data.org/v4/matches/${encodeURIComponent(fixtureId)}`, {
        headers: { 'X-Auth-Token': key }
      })
      const j = await r.json()
      let liveCards = 0
      try {
        if (j.match && j.match.bookings) liveCards = j.match.bookings.length
      } catch (e) {}
      const estimatedCorners = Math.round(Math.random()*6) + 6
      const estimatedCards = liveCards || Math.round(Math.random()*3) + 2
      return res.status(200).json({ liveCorners: 0, liveCards, estimatedCorners, estimatedCards })
    }

    if (provider === 'thesportsdb') {
      // TheSportsDB does not provide corners/cards in free endpoints; return estimates
      const estimatedCorners = Math.round(Math.random()*6) + 6
      const estimatedCards = Math.round(Math.random()*3) + 2
      return res.status(200).json({ liveCorners: 0, liveCards: 0, estimatedCorners, estimatedCards })
    }

    return res.status(400).json({ error: 'Unknown provider' })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: String(err) })
  }
}
