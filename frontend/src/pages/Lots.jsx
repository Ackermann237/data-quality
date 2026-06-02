import { useEffect, useState } from "react";
import { Search, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { getLots } from "../api";

const S = {
  page:  { padding:"28px 32px", background:"#0a0a0f", minHeight:"100vh" },
  title: { fontSize:20, fontWeight:600, color:"#f1f0ee", marginBottom:4 },
  sub:   { fontSize:12, color:"rgba(241,240,238,0.4)", marginBottom:20 },
  bar:   { display:"flex", gap:10, marginBottom:16, alignItems:"center" },
  input: { background:"#16161f", border:"0.5px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 12px 8px 34px", color:"#f1f0ee", fontSize:12, outline:"none", width:280 },
  btn:   (a) => ({ padding:"8px 14px", borderRadius:8, border:"0.5px solid", borderColor:a?"rgba(200,16,46,0.4)":"rgba(255,255,255,0.08)", background:a?"rgba(200,16,46,0.15)":"transparent", color:a?"#ff4d6d":"rgba(241,240,238,0.4)", fontSize:12, cursor:"pointer", fontWeight:a?500:400 }),
  table: { width:"100%", borderCollapse:"collapse" },
  th:    { padding:"10px 14px", fontSize:10, fontWeight:500, color:"rgba(241,240,238,0.3)", textTransform:"uppercase", letterSpacing:"0.08em", textAlign:"left", borderBottom:"0.5px solid rgba(255,255,255,0.06)", background:"#111118" },
  td:    { padding:"10px 14px", fontSize:12, borderBottom:"0.5px solid rgba(255,255,255,0.04)", verticalAlign:"middle" },
};

export default function Lots() {
  const [lots,    setLots]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");
  const [filter,  setFilter]  = useState("all");

  useEffect(() => {
    getLots({ limit:300 }).then(setLots).finally(() => setLoading(false));
  }, []);

  const filtered = lots.filter(l => {
    const q = search.toLowerCase();
    const ok = l.product_name.toLowerCase().includes(q) || l.batch_number.toLowerCase().includes(q) || l.brand.toLowerCase().includes(q);
    return ok && (filter==="all" || (filter==="ok"&&l.is_conform) || (filter==="nc"&&!l.is_conform) || (filter==="drift"&&l.drift_event));
  });

  const conformes = lots.filter(l=>l.is_conform).length;
  const nc        = lots.filter(l=>!l.is_conform).length;
  const drifts    = lots.filter(l=>l.drift_event).length;

  return (
    <div style={S.page}>
      <div style={S.title}>Suivi des lots</div>
      <div style={S.sub}>{lots.length} lots · {conformes} conformes · {nc} NC · {drifts} dérives SPC</div>

      <div style={S.bar}>
        <div style={{ position:"relative" }}>
          <Search size={13} style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"rgba(241,240,238,0.3)" }} />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher lot, produit, marque..." style={S.input} />
        </div>
        {[["all","Tous"],["ok","Conformes"],["nc","Non conformes"],["drift","Dérives SPC"]].map(([k,l])=>(
          <button key={k} onClick={()=>setFilter(k)} style={S.btn(filter===k)}>{l}</button>
        ))}
        <span style={{ marginLeft:"auto", fontSize:11, color:"rgba(241,240,238,0.25)" }}>{filtered.length} résultats</span>
      </div>

      <div style={{ background:"#16161f", border:"0.5px solid rgba(255,255,255,0.07)", borderRadius:12, overflow:"hidden" }}>
        {loading ? (
          <div style={{ display:"flex", justifyContent:"center", padding:40 }}>
            <div style={{ width:28,height:28,border:"2px solid rgba(255,255,255,0.08)",borderTop:"2px solid #c8102e",borderRadius:"50%",animation:"spin 0.8s linear infinite" }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : (
          <div style={{ overflowX:"auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  {["N° lot","Date","Produit","Marque","Ligne","Op.","Vol. ml","Délai","Statut","OQD","SPC"].map(h=>(
                    <th key={h} style={S.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0,120).map(lot => {
                  const oof = lot.fill_volume_ml<98||lot.fill_volume_ml>102;
                  return (
                    <tr key={lot.id} style={{ transition:"background 0.1s" }}
                      onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.02)"}
                      onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                      <td style={{ ...S.td, fontFamily:"DM Mono,monospace", fontSize:11, color:"rgba(241,240,238,0.5)" }}>{lot.batch_number}</td>
                      <td style={{ ...S.td, color:"rgba(241,240,238,0.5)" }}>{lot.batch_date}</td>
                      <td style={{ ...S.td, color:"#f1f0ee", fontWeight:500, maxWidth:140, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{lot.product_name}</td>
                      <td style={{ ...S.td, color:"rgba(241,240,238,0.6)" }}>{lot.brand}</td>
                      <td style={{ ...S.td, color:"rgba(241,240,238,0.5)" }}>{lot.production_line}</td>
                      <td style={{ ...S.td, color:"rgba(241,240,238,0.4)", fontSize:11 }}>{lot.operator}</td>
                      <td style={{ ...S.td, fontFamily:"DM Mono,monospace", color: oof?"#f87171":"rgba(241,240,238,0.7)", fontWeight: oof?500:400 }}>{lot.fill_volume_ml}</td>
                      <td style={{ ...S.td, fontFamily:"DM Mono,monospace", color: lot.release_delay_hours>=24?"#fb923c":"rgba(241,240,238,0.5)" }}>{lot.release_delay_hours}h</td>
                      <td style={S.td}>
                        {lot.is_conform
                          ? <span style={{ display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",background:"rgba(74,222,128,0.1)",color:"#4ade80",borderRadius:20,fontSize:11 }}><CheckCircle size={10}/>OK</span>
                          : <span style={{ display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",background:"rgba(248,113,113,0.1)",color:"#f87171",borderRadius:20,fontSize:11,maxWidth:130,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap" }}><XCircle size={10}/>{lot.defect_type||"NC"}</span>
                        }
                      </td>
                      <td style={{ ...S.td, fontFamily:"DM Mono,monospace", color: lot.oqd?"#4ade80":"rgba(241,240,238,0.25)", fontWeight:500 }}>{lot.oqd?"✓":"✗"}</td>
                      <td style={S.td}>
                        {lot.drift_event && <AlertTriangle size={13} color="#fb923c" />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length===0 && <p style={{ textAlign:"center",padding:32,color:"rgba(241,240,238,0.25)",fontSize:13 }}>Aucun lot trouvé</p>}
            {filtered.length>120 && <p style={{ textAlign:"center",padding:12,fontSize:11,color:"rgba(241,240,238,0.2)",borderTop:"0.5px solid rgba(255,255,255,0.05)" }}>Affichage limité à 120 / {filtered.length} résultats</p>}
          </div>
        )}
      </div>
    </div>
  );
}