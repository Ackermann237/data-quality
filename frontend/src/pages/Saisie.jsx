import { useState } from "react";
import { CheckCircle, XCircle, FlaskConical, Save } from "lucide-react";
import { createLot } from "../api";

const S = {
  page:   { padding:"28px 32px", background:"#0a0a0f", minHeight:"100vh" },
  card:   { background:"#16161f", border:"0.5px solid rgba(255,255,255,0.07)", borderRadius:12, padding:"22px 24px", marginBottom:12 },
  label:  { fontSize:11, color:"rgba(241,240,238,0.4)", marginBottom:6, display:"block", textTransform:"uppercase", letterSpacing:"0.06em" },
  input:  { width:"100%", background:"#1e1e2a", border:"0.5px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"9px 12px", color:"#f1f0ee", fontSize:13, outline:"none", fontFamily:"inherit" },
  grid2:  { display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 },
  sec:    { fontSize:11, fontWeight:500, color:"rgba(241,240,238,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:14, paddingBottom:8, borderBottom:"0.5px solid rgba(255,255,255,0.06)" },
};

const OPERATORS    = ["M. Dupont","Mme. Laurent","M. Mbaye","Mme. Chen","M. Martin"];
const LINES        = ["Ligne A","Ligne B","Ligne C","Ligne D"];
const DEFECT_TYPES = ["Dosage hors tolérance","Bouchon défectueux","Étiquetage incorrect","Fuite flacon","Couleur non conforme","Odeur non conforme"];
const OIL_TYPES    = ["Eau de Parfum","Eau de Toilette","Parfum","Eau de Cologne"];

function genBatch() {
  const d=new Date(), p=(n)=>String(n).padStart(2,"0");
  return `LOT-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${Math.floor(Math.random()*900)+100}`;
}

export default function Saisie() {
  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    batch_number:"", batch_date:today, product_name:"", brand:"",
    oil_type:"Eau de Parfum", production_line:"Ligne A", operator:OPERATORS[0],
    batch_size:1000, fill_volume_ml:100.0, is_conform:true,
    defect_type:"", defect_count:0, release_delay_hours:18.0, oqd:true, drift_event:false,
  });
  const [status,  setStatus]  = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (name, val) => setForm(p => ({ ...p, [name]: val }));

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    set(name,
      type==="checkbox" ? e.target.checked
      : ["batch_size","defect_count"].includes(name) ? parseInt(value)||0
      : ["fill_volume_ml","release_delay_hours"].includes(name) ? parseFloat(value)||0
      : value
    );
  };

  const outOfSpec = form.fill_volume_ml < 98 || form.fill_volume_ml > 102;

  const handleSubmit = async () => {
    if (!form.product_name || !form.brand) return;
    setLoading(true); setStatus(null);
    try {
      await createLot({
        ...form,
        batch_number: form.batch_number || genBatch(),
        defect_type:  form.is_conform ? null : (form.defect_type||"Non spécifié"),
        defect_count: form.is_conform ? 0 : form.defect_count,
        oqd:          form.is_conform && form.release_delay_hours < 24,
      });
      setStatus("success");
      setForm(p => ({ ...p, batch_number:"", product_name:"", brand:"" }));
    } catch { setStatus("error"); }
    finally { setLoading(false); }
  };

  return (
    <div style={S.page}>
      <div style={{ marginBottom:24 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
          <div style={{ width:32,height:32,background:"rgba(200,16,46,0.15)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center" }}>
            <FlaskConical size={16} color="#ff4d6d" />
          </div>
          <div style={{ fontSize:20, fontWeight:600, color:"#f1f0ee" }}>Saisie contrôle qualité</div>
        </div>
        <div style={{ fontSize:12, color:"rgba(241,240,238,0.35)", marginLeft:42 }}>Interface opérateur · Labo Gauchy · Remplace le papier</div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        <div>
          <div style={S.card}>
            <div style={S.sec}>Identification du lot</div>
            <div style={S.grid2}>
              <div>
                <label style={S.label}>N° de lot</label>
                <input name="batch_number" value={form.batch_number} onChange={handleChange} placeholder={genBatch()} style={{ ...S.input, fontFamily:"DM Mono,monospace", fontSize:12 }} />
              </div>
              <div>
                <label style={S.label}>Date</label>
                <input type="date" name="batch_date" value={form.batch_date} onChange={handleChange} style={S.input} />
              </div>
              <div>
                <label style={S.label}>Produit</label>
                <input name="product_name" value={form.product_name} onChange={handleChange} placeholder="ex: Chanel N°5" style={S.input} />
              </div>
              <div>
                <label style={S.label}>Marque</label>
                <input name="brand" value={form.brand} onChange={handleChange} placeholder="ex: Chanel" style={S.input} />
              </div>
              <div>
                <label style={S.label}>Type d'huile</label>
                <select name="oil_type" value={form.oil_type} onChange={handleChange} style={S.input}>
                  {OIL_TYPES.map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={S.label}>Taille lot</label>
                <input type="number" name="batch_size" value={form.batch_size} onChange={handleChange} style={S.input} />
              </div>
            </div>
          </div>

          <div style={S.card}>
            <div style={S.sec}>Mesures labo</div>
            <div style={S.grid2}>
              <div>
                <label style={S.label}>Volume remplissage (ml)</label>
                <input type="number" step="0.1" name="fill_volume_ml" value={form.fill_volume_ml} onChange={handleChange}
                  style={{ ...S.input, fontFamily:"DM Mono,monospace", borderColor: outOfSpec?"rgba(248,113,113,0.5)":"rgba(255,255,255,0.1)", color: outOfSpec?"#f87171":"#f1f0ee" }} />
                {outOfSpec && <div style={{ fontSize:11, color:"#f87171", marginTop:4 }}>⚠ Hors tolérance (98–102 ml)</div>}
              </div>
              <div>
                <label style={S.label}>Délai libération (h)</label>
                <input type="number" step="0.5" name="release_delay_hours" value={form.release_delay_hours} onChange={handleChange} style={S.input} />
              </div>
              <div>
                <label style={S.label}>Ligne de production</label>
                <select name="production_line" value={form.production_line} onChange={handleChange} style={S.input}>
                  {LINES.map(l=><option key={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label style={S.label}>Opérateur</label>
                <select name="operator" value={form.operator} onChange={handleChange} style={S.input}>
                  {OPERATORS.map(o=><option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div style={S.card}>
            <div style={S.sec}>Résultat du contrôle</div>
            <div style={{ display:"flex", gap:10, marginBottom:16 }}>
              {[true,false].map(v => (
                <button key={v} onClick={() => set("is_conform",v)} style={{
                  flex:1, padding:"14px 0", borderRadius:10, border:"0.5px solid",
                  borderColor: form.is_conform===v ? (v?"rgba(74,222,128,0.4)":"rgba(248,113,113,0.4)") : "rgba(255,255,255,0.08)",
                  background: form.is_conform===v ? (v?"rgba(74,222,128,0.1)":"rgba(248,113,113,0.1)") : "transparent",
                  color: form.is_conform===v ? (v?"#4ade80":"#f87171") : "rgba(241,240,238,0.3)",
                  fontSize:13, fontWeight:500, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8,
                }}>
                  {v ? <CheckCircle size={15}/> : <XCircle size={15}/>}
                  {v ? "Conforme" : "Non conforme"}
                </button>
              ))}
            </div>

            {!form.is_conform && (
              <div style={{ background:"rgba(248,113,113,0.06)", border:"0.5px solid rgba(248,113,113,0.15)", borderRadius:8, padding:14, display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div>
                  <label style={S.label}>Type de défaut</label>
                  <select name="defect_type" value={form.defect_type} onChange={handleChange} style={S.input}>
                    <option value="">Sélectionner...</option>
                    {DEFECT_TYPES.map(d=><option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={S.label}>Nb défauts</label>
                  <input type="number" name="defect_count" value={form.defect_count} onChange={handleChange} style={S.input} />
                </div>
              </div>
            )}

            <div style={{ marginTop:20, padding:"14px", background:"rgba(255,255,255,0.03)", borderRadius:8, border:"0.5px solid rgba(255,255,255,0.06)" }}>
              <div style={{ fontSize:11, color:"rgba(241,240,238,0.35)", marginBottom:8 }}>Récapitulatif automatique</div>
              {[
                ["OQD", form.is_conform && form.release_delay_hours<24 ? "✓ Oui":"✗ Non", form.is_conform && form.release_delay_hours<24 ? "#4ade80":"#f87171"],
                ["Statut SPC", outOfSpec ? "⚠ Hors tolérance":"✓ Dans les limites", outOfSpec?"#fb923c":"#4ade80"],
                ["Délai", form.release_delay_hours<24 ? "✓ Conforme":"⚠ Dépassé", form.release_delay_hours<24?"#4ade80":"#fb923c"],
              ].map(([l,v,c])=>(
                <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"4px 0", borderBottom:"0.5px solid rgba(255,255,255,0.04)", fontSize:12 }}>
                  <span style={{ color:"rgba(241,240,238,0.4)" }}>{l}</span>
                  <span style={{ color:c, fontWeight:500 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={S.card}>
            <button onClick={handleSubmit} disabled={loading||!form.product_name||!form.brand} style={{
              width:"100%", padding:"13px 0", borderRadius:9, border:"none",
              background: (!form.product_name||!form.brand) ? "rgba(255,255,255,0.06)" : "#c8102e",
              color: (!form.product_name||!form.brand) ? "rgba(241,240,238,0.25)" : "#fff",
              fontSize:13, fontWeight:600, cursor: loading?"wait":(!form.product_name||!form.brand)?"not-allowed":"pointer",
              display:"flex", alignItems:"center", justifyContent:"center", gap:8,
            }}>
              <Save size={15} />
              {loading ? "Enregistrement..." : "Valider le contrôle"}
            </button>

            {status==="success" && (
              <div style={{ marginTop:10, background:"rgba(74,222,128,0.08)", border:"0.5px solid rgba(74,222,128,0.2)", borderRadius:8, padding:"10px 14px", fontSize:12, color:"#4ade80", display:"flex", alignItems:"center", gap:8 }}>
                <CheckCircle size={14}/> Lot enregistré avec succès
              </div>
            )}
            {status==="error" && (
              <div style={{ marginTop:10, background:"rgba(248,113,113,0.08)", border:"0.5px solid rgba(248,113,113,0.2)", borderRadius:8, padding:"10px 14px", fontSize:12, color:"#f87171", display:"flex", alignItems:"center", gap:8 }}>
                <XCircle size={14}/> Erreur — vérifiez que le backend est démarré
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}