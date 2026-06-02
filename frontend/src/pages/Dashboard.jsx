import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, ReferenceLine } from "recharts";
import { getKPIs, getPareto, getConformiteParLigne, getSPC } from "../api";

const S = {
  page:    { padding: "28px 32px", background: "#0a0a0f", minHeight: "100vh" },
  topbar:  { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 },
  title:   { fontSize: 20, fontWeight: 600, color: "#f1f0ee" },
  sub:     { fontSize: 12, color: "rgba(241,240,238,0.4)", marginTop: 3 },
  badge:   { background: "rgba(200,16,46,0.2)", color: "#ff4d6d", fontSize: 11, padding: "4px 10px", borderRadius: 20, border: "0.5px solid rgba(200,16,46,0.4)", fontWeight: 500 },
  grid4:   { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 16 },
  grid2:   { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 },
  card:    { background: "#16161f", border: "0.5px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "16px 18px" },
  kLabel:  { fontSize: 10, color: "rgba(241,240,238,0.35)", textTransform: "uppercase", letterSpacing: "0.08em" },
  kValue:  { fontFamily: "'DM Mono',monospace", fontSize: 26, fontWeight: 500, marginTop: 4 },
  kUnit:   { fontSize: 12, color: "rgba(241,240,238,0.3)", marginLeft: 3 },
  kTarget: { fontSize: 10, color: "rgba(241,240,238,0.25)", marginTop: 4 },
  track:   { height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, marginTop: 10, overflow: "hidden" },
  cTitle:  { fontSize: 11, fontWeight: 500, color: "rgba(241,240,238,0.5)", marginBottom: 14, display: "flex", alignItems: "center", gap: 7 },
  dot:     (c) => ({ width: 6, height: 6, borderRadius: "50%", background: c }),
};

const tt = {
  contentStyle: { background: "#1e1e2a", border: "0.5px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 },
  labelStyle:   { color: "rgba(241,240,238,0.5)" },
  itemStyle:    { color: "#f1f0ee" },
};

function KpiCard({ label, value, unit, color, target, pct }) {
  return (
    <div style={S.card}>
      <div style={S.kLabel}>{label}</div>
      <div style={{ ...S.kValue, color }}>{value}<span style={S.kUnit}>{unit}</span></div>
      <div style={S.kTarget}>Cible : {target}</div>
      <div style={S.track}><div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 2 }} /></div>
    </div>
  );
}

export default function Dashboard() {
  const [kpis,    setKpis]    = useState(null);
  const [pareto,  setPareto]  = useState([]);
  const [lignes,  setLignes]  = useState([]);
  const [spc,     setSpc]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getKPIs(), getPareto(), getConformiteParLigne(), getSPC()])
      .then(([k, p, l, s]) => {
        setKpis(k);
        setPareto(p.pareto || []);
        setLignes(l);
        setSpc(s);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"100vh" }}>
      <div style={{ width:32, height:32, border:"2px solid rgba(255,255,255,0.1)", borderTop:"2px solid #c8102e", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const spcData = spc?.data?.slice(-40).map((d,i) => ({ i, v: d.fill_volume_ml, drift: d.drift_event })) || [];

  return (
    <div style={S.page}>
      <div style={S.topbar}>
        <div>
          <div style={S.title}>Dashboard qualité</div>
          <div style={S.sub}>Usine Gauchy · {kpis?.total_lots} lots analysés · Données temps réel</div>
        </div>
        <div style={S.badge}>● LIVE</div>
      </div>

      <div style={S.grid4}>
        <KpiCard label="Taux conformité" value={kpis?.taux_conformite} unit="%" color="#4ade80" target="96–98%" pct={kpis?.taux_conformite} />
        <KpiCard label="OQD" value={kpis?.oqd_rate} unit="%" color="#60a5fa" target="~94%" pct={kpis?.oqd_rate} />
        <KpiCard label="Délai labo moyen" value={kpis?.avg_release_delay} unit="h" color="#e2e2e2" target="< 24h" pct={(kpis?.avg_release_delay/24)*100} />
        <KpiCard label="Dérives SPC" value={kpis?.total_drift_events} unit="lots" color="#fb923c" target="< 40" pct={(kpis?.total_drift_events/40)*100} />
      </div>

      <div style={S.grid2}>
        <div style={S.card}>
          <div style={S.cTitle}><div style={S.dot("#c8102e")} />Pareto des défauts</div>
          <div style={{ position:"relative", height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pareto} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid strokeDasharray="2 4" horizontal={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fontSize:10, fill:"rgba(241,240,238,0.3)" }} axisLine={false} tickLine={false} />
                <YAxis dataKey="defect_type" type="category" tick={{ fontSize:10, fill:"rgba(241,240,238,0.4)" }} width={140} axisLine={false} tickLine={false} />
                <Tooltip {...tt} formatter={(v) => [`${v} lots`]} />
                <Bar dataKey="count" radius={[0,4,4,0]}>
                  {pareto.map((_, i) => (
                    <Cell key={i} fill={i===0?"#c8102e":i===1?"#e03050":i===2?"#f06070":"#f8a0a8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={S.card}>
          <div style={S.cTitle}><div style={S.dot("#60a5fa")} />Carte SPC · Volume remplissage (ml)</div>
          <div style={{ display:"flex", gap:16, marginBottom:10 }}>
            {[["UCL","102 ml","#fb923c"],["Cible","100 ml","#60a5fa"],["LCL","98 ml","#fb923c"]].map(([l,v,c])=>(
              <div key={l} style={{ fontSize:10 }}>
                <span style={{ color:"rgba(241,240,238,0.35)" }}>{l} </span>
                <span style={{ color:c, fontFamily:"DM Mono,monospace" }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ position:"relative", height:160 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={spcData} margin={{ top:4, right:8, bottom:0, left:0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="i" hide />
                <YAxis domain={[96,103]} tick={{ fontSize:9, fill:"rgba(241,240,238,0.3)" }} axisLine={false} tickLine={false} width={28} />
                <Tooltip {...tt} formatter={(v)=>[`${v} ml`]} />
                <ReferenceLine y={102} stroke="#fb923c" strokeDasharray="3 3" strokeWidth={0.8} />
                <ReferenceLine y={100} stroke="rgba(96,165,250,0.5)" strokeWidth={1} />
                <ReferenceLine y={98}  stroke="#fb923c" strokeDasharray="3 3" strokeWidth={0.8} />
                <Line type="monotone" dataKey="v" stroke="#60a5fa" strokeWidth={1.5} dot={(p) => p.payload.drift ? <circle key={p.key} cx={p.cx} cy={p.cy} r={3} fill="#c8102e" /> : null} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div style={{ fontSize:10, color:"rgba(241,240,238,0.25)", marginTop:6 }}>
            ● Points rouges = dérives détectées
          </div>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
        <div style={S.card}>
          <div style={S.cTitle}><div style={S.dot("#4ade80")} />Conformité par ligne</div>
          <div style={{ position:"relative", height:120 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lignes}>
                <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="production_line" tick={{ fontSize:10, fill:"rgba(241,240,238,0.4)" }} axisLine={false} tickLine={false} />
                <YAxis domain={[90,100]} tick={{ fontSize:9, fill:"rgba(241,240,238,0.3)" }} unit="%" axisLine={false} tickLine={false} width={28} />
                <Tooltip {...tt} formatter={(v)=>[`${v}%`]} />
                <Bar dataKey="taux_conformite" fill="#4ade80" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {[
          { label:"Lots conformes",   value: Math.round((kpis?.taux_conformite/100)*kpis?.total_lots), color:"#4ade80" },
          { label:"Non-conformités",  value: kpis?.total_lots - Math.round((kpis?.taux_conformite/100)*kpis?.total_lots), color:"#f87171" },
          { label:"400 000",          value: "parfums/jour", color:"#a78bfa", raw: true },
        ].map(({label,value,color,raw})=>(
          <div key={label} style={{ ...S.card, display:"flex", flexDirection:"column", justifyContent:"center" }}>
            <div style={{ fontFamily: raw?"DM Sans,sans-serif":"DM Mono,monospace", fontSize: raw?13:28, fontWeight:500, color }}>{value}</div>
            <div style={{ fontSize:11, color:"rgba(241,240,238,0.35)", marginTop:4 }}>{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}