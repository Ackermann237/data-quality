"""
alertes_auto.py
QualityLab 4.0 — Étape 5 : Alertes automatiques
Détecte les dérives SPC en base SQLite et envoie des emails via Gmail.
Lance en boucle toutes les 5 minutes (configurable).
100% gratuit — smtplib natif Python + Gmail App Password.
"""

import os
import time
import smtplib
import sqlite3
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text      import MIMEText
from datetime             import datetime
from dotenv               import load_dotenv

# ── Configuration ─────────────────────────────────────────────────────────────
load_dotenv()

GMAIL_USER       = os.getenv("GMAIL_USER")
GMAIL_PASSWORD   = os.getenv("GMAIL_APP_PASSWORD")
ALERT_RECIPIENT  = os.getenv("ALERT_RECIPIENT", GMAIL_USER)
DB_PATH          = os.path.join(os.path.dirname(__file__), "data", "qualitylab.db")
CHECK_INTERVAL   = 300   # secondes entre chaque analyse (5 min)
SPC_UCL          = 102.0 # Upper Control Limit
SPC_LCL          = 98.0  # Lower Control Limit

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level   = logging.INFO,
    format  = "%(asctime)s [%(levelname)s] %(message)s",
    datefmt = "%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger("QualityLab.Alertes")


# ─────────────────────────────────────────────────────────────────────────────
# DÉTECTION DES DÉRIVES
# ─────────────────────────────────────────────────────────────────────────────
def detect_drifts() -> list[dict]:
    """
    Interroge SQLite pour trouver les lots avec dérive SPC
    ou volume hors tolérance détectés depuis la dernière analyse.
    Retourne une liste de dicts avec les infos du lot.
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    # Lots avec dérive SPC explicite
    cursor.execute("""
        SELECT batch_number, batch_date, product_name, brand,
               production_line, operator, fill_volume_ml,
               is_conform, defect_type, release_delay_hours
        FROM lots
        WHERE drift_event = 1
        ORDER BY batch_date DESC
        LIMIT 10
    """)
    drift_lots = [dict(row) for row in cursor.fetchall()]

    # Lots avec volume hors tolérance (UCL/LCL)
    cursor.execute("""
        SELECT batch_number, batch_date, product_name, brand,
               production_line, operator, fill_volume_ml,
               is_conform, defect_type, release_delay_hours
        FROM lots
        WHERE fill_volume_ml < ? OR fill_volume_ml > ?
        ORDER BY batch_date DESC
        LIMIT 10
    """, (SPC_LCL, SPC_UCL))
    oof_lots = [dict(row) for row in cursor.fetchall()]

    # Lots non conformes récents
    cursor.execute("""
        SELECT batch_number, batch_date, product_name, brand,
               production_line, operator, fill_volume_ml,
               is_conform, defect_type, release_delay_hours
        FROM lots
        WHERE is_conform = 0
        ORDER BY batch_date DESC
        LIMIT 10
    """)
    nc_lots = [dict(row) for row in cursor.fetchall()]

    # KPIs globaux pour le résumé
    cursor.execute("""
        SELECT
            COUNT(*) as total,
            SUM(CASE WHEN is_conform = 1 THEN 1 ELSE 0 END) as conformes,
            SUM(CASE WHEN oqd = 1 THEN 1 ELSE 0 END) as oqd_ok,
            AVG(release_delay_hours) as avg_delay,
            SUM(CASE WHEN drift_event = 1 THEN 1 ELSE 0 END) as drifts
        FROM lots
    """)
    kpis = dict(cursor.fetchone())
    conn.close()

    return {
        "drift_lots": drift_lots,
        "oof_lots":   oof_lots,
        "nc_lots":    nc_lots,
        "kpis":       kpis,
    }


# ─────────────────────────────────────────────────────────────────────────────
# CONSTRUCTION DE L'EMAIL HTML
# ─────────────────────────────────────────────────────────────────────────────
def build_email_html(data: dict) -> str:
    """
    Génère un email HTML professionnel avec les alertes détectées.
    Style inspiré des rapports qualité industriels L'Oréal.
    """
    now    = datetime.now().strftime("%d/%m/%Y à %H:%M")
    kpis   = data["kpis"]
    total  = kpis["total"] or 1
    conf   = round((kpis["conformes"] / total) * 100, 1)
    oqd    = round((kpis["oqd_ok"]    / total) * 100, 1)
    delay  = round(kpis["avg_delay"] or 0, 1)
    drifts = kpis["drifts"]

    def lot_rows(lots, alert_color):
        if not lots:
            return "<tr><td colspan='6' style='text-align:center;color:#999;padding:12px;'>Aucun lot détecté</td></tr>"
        rows = ""
        for l in lots:
            vol_color = "#e74c3c" if (l["fill_volume_ml"] < SPC_LCL or l["fill_volume_ml"] > SPC_UCL) else "#2c3e50"
            rows += f"""
            <tr style='border-bottom:1px solid #f0f0f0;'>
              <td style='padding:8px 10px;font-family:monospace;font-size:12px;color:#666;'>{l['batch_number']}</td>
              <td style='padding:8px 10px;'>{l['batch_date']}</td>
              <td style='padding:8px 10px;font-weight:500;'>{l['product_name']}</td>
              <td style='padding:8px 10px;'>{l['production_line']}</td>
              <td style='padding:8px 10px;font-family:monospace;color:{vol_color};font-weight:600;'>{l['fill_volume_ml']} ml</td>
              <td style='padding:8px 10px;'>{l['operator']}</td>
            </tr>"""
        return rows

    html = f"""
<!DOCTYPE html>
<html>
<head><meta charset='UTF-8'></head>
<body style='margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;'>

<div style='max-width:680px;margin:20px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);'>

  <!-- Header -->
  <div style='background:#1a1a2e;padding:24px 28px;'>
    <div style='display:flex;align-items:center;gap:12px;'>
      <div style='background:#c8102e;width:36px;height:36px;border-radius:8px;display:flex;align-items:center;justify-content:center;'>
        <span style='color:#fff;font-size:18px;'>⚗</span>
      </div>
      <div>
        <div style='color:#fff;font-size:18px;font-weight:700;'>QualityLab 4.0 — Rapport d'alertes</div>
        <div style='color:rgba(255,255,255,0.5);font-size:12px;margin-top:2px;'>L'Oréal Gauchy · Détection automatique · {now}</div>
      </div>
    </div>
  </div>

  <!-- KPI Strip -->
  <div style='background:#f8f9fa;padding:16px 28px;border-bottom:1px solid #e9ecef;display:flex;gap:0;'>
    {''.join([
        f"<div style='flex:1;text-align:center;border-right:1px solid #dee2e6;padding:0 12px;'>"
        f"<div style='font-size:22px;font-weight:700;color:{c};font-family:monospace;'>{v}</div>"
        f"<div style='font-size:11px;color:#6c757d;margin-top:2px;text-transform:uppercase;letter-spacing:0.06em;'>{l}</div>"
        f"</div>"
        for v, l, c in [
            (f"{conf}%", "Conformité", "#27ae60"),
            (f"{oqd}%",  "OQD",        "#2980b9"),
            (f"{delay}h","Délai moy.", "#2c3e50"),
            (drifts,     "Dérives SPC","#e67e22"),
        ]
    ])}
  </div>

  <div style='padding:24px 28px;'>

    <!-- Dérives SPC -->
    <div style='margin-bottom:24px;'>
      <div style='display:flex;align-items:center;gap:8px;margin-bottom:12px;'>
        <div style='width:10px;height:10px;border-radius:50%;background:#e67e22;'></div>
        <h3 style='margin:0;font-size:14px;color:#2c3e50;'>Dérives SPC détectées ({len(data["drift_lots"])} lots)</h3>
      </div>
      <table style='width:100%;border-collapse:collapse;font-size:13px;'>
        <thead>
          <tr style='background:#fff8f0;'>
            {''.join(f"<th style='padding:8px 10px;text-align:left;font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.06em;font-weight:500;'>{h}</th>" for h in ["N° lot","Date","Produit","Ligne","Volume","Opérateur"])}
          </tr>
        </thead>
        <tbody>{lot_rows(data["drift_lots"], "#e67e22")}</tbody>
      </table>
    </div>

    <!-- Hors tolérance -->
    <div style='margin-bottom:24px;'>
      <div style='display:flex;align-items:center;gap:8px;margin-bottom:12px;'>
        <div style='width:10px;height:10px;border-radius:50%;background:#e74c3c;'></div>
        <h3 style='margin:0;font-size:14px;color:#2c3e50;'>Volumes hors tolérance ({len(data["oof_lots"])} lots · spec 98–102 ml)</h3>
      </div>
      <table style='width:100%;border-collapse:collapse;font-size:13px;'>
        <thead>
          <tr style='background:#fff5f5;'>
            {''.join(f"<th style='padding:8px 10px;text-align:left;font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.06em;font-weight:500;'>{h}</th>" for h in ["N° lot","Date","Produit","Ligne","Volume","Opérateur"])}
          </tr>
        </thead>
        <tbody>{lot_rows(data["oof_lots"], "#e74c3c")}</tbody>
      </table>
    </div>

    <!-- Non-conformités -->
    <div style='margin-bottom:24px;'>
      <div style='display:flex;align-items:center;gap:8px;margin-bottom:12px;'>
        <div style='width:10px;height:10px;border-radius:50%;background:#c8102e;'></div>
        <h3 style='margin:0;font-size:14px;color:#2c3e50;'>Lots non conformes récents ({len(data["nc_lots"])} lots)</h3>
      </div>
      <table style='width:100%;border-collapse:collapse;font-size:13px;'>
        <thead>
          <tr style='background:#fff5f5;'>
            {''.join(f"<th style='padding:8px 10px;text-align:left;font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.06em;font-weight:500;'>{h}</th>" for h in ["N° lot","Date","Produit","Ligne","Volume","Opérateur"])}
          </tr>
        </thead>
        <tbody>{lot_rows(data["nc_lots"], "#c8102e")}</tbody>
      </table>
    </div>

  </div>

  <!-- Footer -->
  <div style='background:#f8f9fa;padding:14px 28px;border-top:1px solid #e9ecef;'>
    <div style='font-size:11px;color:#adb5bd;'>
      QualityLab 4.0 · Système automatique · Usine L'Oréal Gauchy (simulation) · Ne pas répondre à cet email
    </div>
  </div>

</div>
</body>
</html>
"""
    return html


# ─────────────────────────────────────────────────────────────────────────────
# ENVOI DE L'EMAIL
# ─────────────────────────────────────────────────────────────────────────────
def send_alert_email(data: dict) -> bool:
    """
    Envoie l'email d'alerte via Gmail SMTP.
    Retourne True si succès, False sinon.
    """
    if not GMAIL_USER or not GMAIL_PASSWORD:
        log.error("Variables GMAIL_USER / GMAIL_APP_PASSWORD manquantes dans .env")
        return False

    total_alerts = (
        len(data["drift_lots"]) +
        len(data["oof_lots"])   +
        len(data["nc_lots"])
    )

    if total_alerts == 0:
        log.info("Aucune alerte à envoyer — tous les lots sont conformes ✓")
        return True

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"[QualityLab 4.0] ⚠ {total_alerts} alertes qualité détectées — Usine Gauchy"
    msg["From"]    = f"QualityLab 4.0 <{GMAIL_USER}>"
    msg["To"]      = ALERT_RECIPIENT

    html_part = MIMEText(build_email_html(data), "html", "utf-8")
    msg.attach(html_part)

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(GMAIL_USER, GMAIL_PASSWORD.replace(" ", ""))
            server.sendmail(GMAIL_USER, ALERT_RECIPIENT, msg.as_string())
        log.info(f"Email envoyé → {ALERT_RECIPIENT} ({total_alerts} alertes)")
        return True
    except smtplib.SMTPAuthenticationError:
        log.error("Erreur authentification Gmail — vérifie GMAIL_APP_PASSWORD dans .env")
        return False
    except Exception as e:
        log.error(f"Erreur envoi email : {e}")
        return False


# ─────────────────────────────────────────────────────────────────────────────
# BOUCLE PRINCIPALE
# ─────────────────────────────────────────────────────────────────────────────
def run_once():
    """Lance une seule analyse et envoie l'email si nécessaire."""
    log.info("Analyse de la base SQLite en cours...")
    data = detect_drifts()
    kpis = data["kpis"]
    log.info(f"KPIs : conformité={round((kpis['conformes']/(kpis['total'] or 1))*100,1)}% | dérives={kpis['drifts']} | NC={len(data['nc_lots'])}")
    send_alert_email(data)


def run_loop():
    """Boucle infinie — analyse toutes les CHECK_INTERVAL secondes."""
    log.info(f"QualityLab 4.0 — Alertes automatiques démarrées (intervalle : {CHECK_INTERVAL}s)")
    log.info(f"Destinataire : {ALERT_RECIPIENT}")
    while True:
        run_once()
        log.info(f"Prochaine analyse dans {CHECK_INTERVAL//60} minutes...")
        time.sleep(CHECK_INTERVAL)


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1 and sys.argv[1] == "--once":
        # Mode test : une seule analyse
        run_once()
    else:
        # Mode production : boucle infinie
        run_loop()