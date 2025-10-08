import { useState } from 'react';

export default function Home() {
  const [date, setDate] = useState(new Date().toISOString().slice(0,10));
  const [fixtures, setFixtures] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [teamStats, setTeamStats] = useState({});

  async function fetchFixtures() {
    setLoading(true);
    setFixtures(null);
    const r = await fetch(`/api/football?action=fixtures&date=${date}`);
    const json = await r.json();
    setFixtures(json.data || json);
    setLoading(false);
  }

  async function openMatch(match) {
    setSelected(match);
    const homeId = match.time_mandante_id || (match.mandante && match.mandante.time_id);
    const awayId = match.time_visitante_id || (match.visitante && match.visitante.time_id);
    if (!homeId || !awayId) return;
    const [h, a] = await Promise.all([
      fetch(`/api/football?action=team-stats&team_id=${homeId}&last=6`).then(r=>r.json()),
      fetch(`/api/football?action=team-stats&team_id=${awayId}&last=6`).then(r=>r.json()),
    ]);
    setTeamStats({ home: h, away: a });
  }

  return (
    <div style={{fontFamily:'Inter, sans-serif', padding:20, maxWidth:980, margin:'0 auto'}}>
      <h1>Chuvadegren — Pré-jogo & Ao-vivo</h1>
      <div style={{display:'flex', gap:8, marginBottom:12}}>
        <input type='date' value={date} onChange={e=>setDate(e.target.value)} />
        <button onClick={fetchFixtures}>Buscar</button>
      </div>
      {loading && <div>Carregando partidas...</div>}
      {fixtures && Array.isArray(fixtures) && fixtures.map(f => (
        <div key={f.partida_id || f.id} style={{border:'1px solid #ddd', padding:12, borderRadius:8, marginBottom:8}}>
          <div style={{display:'flex', justifyContent:'space-between'}}>
            <div>
              <strong>{(f.mandante && f.mandante.nome_popular) || 'Mandante'}</strong> x <strong>{(f.visitante && f.visitante.nome_popular) || 'Visitante'}</strong>
            </div>
            <button onClick={()=>openMatch(f)}>Ver pré-jogo</button>
          </div>
        </div>
      ))}
      {selected && (
        <div style={{marginTop:20}}>
          <h2>Estatísticas pré-jogo</h2>
          <div style={{display:'flex', gap:20}}>
            <div style={{flex:1}}>
              <h3>Mandante</h3>
              <pre>{JSON.stringify(teamStats.home, null, 2)}</pre>
            </div>
            <div style={{flex:1}}>
              <h3>Visitante</h3>
              <pre>{JSON.stringify(teamStats.away, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}