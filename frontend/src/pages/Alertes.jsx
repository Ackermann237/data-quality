import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle, RefreshCw, Bell } from "lucide-react";
import { getAlertes, detecterAlertes, resoudreAlerte, getAlertesStats } from "../api";

const S = {
  page:  { padding:"28px 32px", background:"#0a0a0f", minHeight:"100vh" },
  title: { fontSize:20, fontWeight:600, color:"#f1f0ee", marginBottom:4 },
  sub:   { fontSize:12, color:"rgba(241,240,238,0.4)", marginBottom:20 },
  card:  { background:"#16161f", border:"0.5px solid rgba(255,255,255,0.07)", borderRadius:12, padding:"16px 18px" },
  stat:  { background:"#16161f", border:"0.5px solid rgba(255,255,255,0.07)", borderRadius:12, padding:"14px 16px" },
};

const OPERATORS = ["M. Dupont","Mme. Laurent","M. Mbaye","Mme. Chen","M. Martin"];

export default function Alertes() {
  const [alertes,  setAlertes]  = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [scanning, setScanning] = useState(false);
  const [operator, setOperator] = useState(OPERATORS[0]);
  const [msg,      setMsg]      = useState(null);

  const load = async () => {
    const [a, s] = await Promise.all([getAlertes(), getAlertesStats()]);
    setAlertes(a); setStats(s);
  };

  useEffect(() => { load().finally(()=>setLoading(false)); }, []);

  const handleDetect = async () => {
    setScanning(true);
    const r = await detecterAlertes();
    setMsg(r.message);
    await load();
    setScanning(false);
    setTimeout(()=>setMsg(null), 4000);
  };

  const handleResolve = async (id) => {
    await resoudreAlerte(id, operator);
    await load();
  };

  const typeColor = (t) => t==="Dérive SPC" ? { bg:"rgba(251,146,60,0.1)", border:"rgba(251,146,60,0.2)", text:"#fb923c" } : { bg:"rgba(248,113,113,0.1)", border:"rgba(248,113,113,0.2)", text:"#f87171" };

  return (
    <div style={S.page}>
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:20 }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
            <div style={{ width:32,height:32,background:"rgba(251,146,60,0.12)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center" }}>
              <Bell size={16} color="#fb923c" />
            </div>
            <div style={S.title}>Alertes SPC</div>
          </div>
          <div style={S.sub}>Détection automatique des dérives qualité · Labo Gauchy</div>
        </div>
        <button onClick={handleDetect} disabled={scanning} style={{
          display:"flex", alignItems:"center", gap:8, padding:"9px 16px",
          background: scanning?"rgba(255,255,255,0.05)":"#c8102e",
          border:"none", borderRadius:8, color:"#fff", fontSize:12, fontWeight:500, cursor:scanning?"wait":"pointer",
        }}>
          <RefreshCw size={14} style={{ animation:scanning?"spin 0.8s linear infinite":"none" }} />
          {scanning ? "Scan en cours..." : "Lancer détection"}
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </button>
      </div>

      {msg && (
        <div style={{ background:"rgba(74,222,128,0.08)", border:"0.5px solid rgba(74,222,128,0.2)", borderRadius:8, padding:"10px 14px", fontSize:12, color:"#4ade80", marginBottom:14, display:"flex", alignItems:"center", gap:8 }}>
          <CheckCircle size={13}/>{msg}
        </div>
      )}

      {stats && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:10, marginBottom:16 }}>
          {[
            ["Total alertes",   stats.total,           "#f1f0ee"],
            ["Actives",         stats.actives,         "#f87171"],
            ["Résolues",        stats.resolues,        "#4ade80"],
            ["Dérives SPC",     stats.derives_spc,     "#fb923c"],
            ["Non-conformités", stats.non_conformites, "#f87171"],
          ].map(([l,v,c])=>(
            <div key={l} style={S.stat}>
              <div style={{ fontSize:10, color:"rgba(241,240,238,0.35)", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>{l}</div>
              <div style={{ fontSize:24, fontWeight:500, color:c, fontFamily:"DM Mono,monospace" }}>{v}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
        <span style={{ fontSize:12, color:"rgba(241,240,238,0.4)" }}>Résoudre en tant que</span>
        <select value={operator} onChange={e=>setOperator(e.target.value)} style={{ background:"#16161f", border:"0.5px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"7px 12px", color:"#f1f0ee", fontSize:12, outline:"none" }}>
          {OPERATORS.map(o=><option key={o}>{o}</option>)}
        </select>
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:40 }}>
            <div style={{ width:28,height:28,border:"2px solid rgba(255,255,255,0.08)",borderTop:"2px solid #c8102e",borderRadius:"50%",animation:"spin 0.8s linear infinite" }} />
          </div>
        ) : alertes.length===0 ? (
          <div style={{ background:"#16161f", border:"0.5px solid rgba(255,255,255,0.07)", borderRadius:12, padding:40, textAlign:"center" }}>
            <CheckCircle size={28} color="#4ade80" style={{ margin:"0 auto 12px" }} />
            <div style={{ fontSize:14, fontWeight:500, color:"#f1f0ee", marginBottom:4 }}>Aucune alerte active</div>
            <div style={{ fontSize:12, color:"rgba(241,240,238,0.3)" }}>Lance une détection pour analyser les lots récents</div>
          </div>
        ) : alertes.map(a => {
          const tc = typeColor(a.alert_type);
          return (
            <div key={a.id} style={{
              background:"#16161f", border:`0.5px solid ${tc.border}`, borderRadius:10, padding:"14px 16px",
              display:"flex", alignItems:"flex-start", justifyContent:"space-between",
            }}>
              <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
                <div style={{ width:32,height:32,background:tc.bg,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,marginTop:1 }}>
                  <AlertTriangle size={15} color={tc.text} />
                </div>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                    <span style={{ background:tc.bg, color:tc.text, fontSize:10, fontWeight:500, padding:"2px 8px", borderRadius:20, border:`0.5px solid ${tc.border}` }}>{a.alert_type}</span>
                    <span style={{ fontSize:10, color:"rgba(241,240,238,0.25)", fontFamily:"DM Mono,monospace" }}>{a.alert_date}</span>
                  </div>
                  <div style={{ fontSize:13, fontWeight:500, color:"#f1f0ee", marginBottom:3 }}>{a.product_name}</div>
                  <div style={{ fontSize:11, color:"rgba(241,240,238,0.4)" }}>
                    Lot <span style={{ fontFamily:"DM Mono,monospace" }}>{a.batch_number}</span> · {a.production_line} · <span style={{ fontFamily:"DM Mono,monospace" }}>{a.fill_volume_ml} ml</span>
                  </div>
                </div>
              </div>
              <button onClick={()=>handleResolve(a.id)} style={{
                display:"flex", alignItems:"center", gap:6, padding:"7px 12px",
                background:"rgba(74,222,128,0.08)", border:"0.5px solid rgba(74,222,128,0.2)",
                borderRadius:7, color:"#4ade80", fontSize:11, fontWeight:500, cursor:"pointer", flexShrink:0,
              }}>
                <CheckCircle size={12}/> Résoudre
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}