"""
main.py
QualityLab 4.0 — Point d'entrée FastAPI
Lance le serveur, initialise la BDD, importe les données CSV,
et enregistre tous les routeurs REST.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import os

from database import init_db, SessionLocal, LotDB
from routes.lots      import router as lots_router
from routes.controles import router as controles_router
from routes.alertes   import router as alertes_router

# ── Initialisation FastAPI ────────────────────────────────────────────────────
app = FastAPI(
    title       = "QualityLab 4.0 API",
    description = "API REST · Pilotage qualité labo parfums · L'Oréal Gauchy (simulation)",
    version     = "1.0.0",
)

# ── CORS : autorise le frontend React (port 5173 par défaut Vite) ─────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins     = ["http://localhost:5173", "http://localhost:3000"],
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

# ── Enregistrement des routeurs ───────────────────────────────────────────────
app.include_router(lots_router)
app.include_router(controles_router)
app.include_router(alertes_router)


# ─────────────────────────────────────────────────────────────────────────────
# IMPORT CSV → SQLite au démarrage
# Charge les 750 lots générés par generate.py dans la base de données
# ─────────────────────────────────────────────────────────────────────────────
def import_csv_to_db():
    csv_path = os.path.join(os.path.dirname(__file__), "data", "quality_data.csv")

    if not os.path.exists(csv_path):
        print("[WARN] quality_data.csv introuvable — lance d'abord generate.py")
        return

    db = SessionLocal()
    try:
        existing = db.query(LotDB).count()
        if existing > 0:
            print(f"[INFO] Base déjà peuplée ({existing} lots) → import ignoré")
            return

        df = pd.read_csv(csv_path)

        # Conversion booléens
        for bool_col in ["is_conform", "oqd", "drift_event"]:
            df[bool_col] = df[bool_col].astype(str).str.lower() == "true"

        # Remplacement NaN → None
        df = df.where(pd.notnull(df), None)

        # CORRECTION : rend chaque batch_number unique en ajoutant l'index
        df["batch_number"] = df["batch_number"] + "-" + df.index.astype(str)

        lots = [LotDB(**row) for row in df.to_dict(orient="records")]
        db.bulk_save_objects(lots)
        db.commit()
        print(f"[OK] {len(lots)} lots importés dans SQLite")

    finally:
        db.close()


# ─────────────────────────────────────────────────────────────────────────────
# ÉVÉNEMENTS DE DÉMARRAGE
# ─────────────────────────────────────────────────────────────────────────────
@app.on_event("startup")
async def startup_event():
    """Initialise la BDD et importe les données au lancement du serveur."""
    init_db()
    import_csv_to_db()
    print("[OK] QualityLab 4.0 API démarrée ✓")


# ─────────────────────────────────────────────────────────────────────────────
# ENDPOINT RACINE
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "app":     "QualityLab 4.0",
        "status":  "running",
        "docs":    "/docs",
        "version": "1.0.0"
    }