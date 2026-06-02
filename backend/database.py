"""
database.py
QualityLab 4.0 — Connexion SQLite + initialisation des tables
Utilise SQLAlchemy comme ORM pour abstraire les requêtes SQL.
"""

from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, Date
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# ── Chemin base de données ────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH  = os.path.join(BASE_DIR, "data", "qualitylab.db")
DB_URL   = f"sqlite:///{DB_PATH}"

# ── Moteur SQLAlchemy ─────────────────────────────────────────────────────────
engine = create_engine(
    DB_URL,
    connect_args={"check_same_thread": False}  # nécessaire pour SQLite + FastAPI
)

# ── Session factory ───────────────────────────────────────────────────────────
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ── Base pour les modèles ORM ─────────────────────────────────────────────────
Base = declarative_base()


# ─────────────────────────────────────────────────────────────────────────────
# TABLES
# ─────────────────────────────────────────────────────────────────────────────

class LotDB(Base):
    """Table des lots de production."""
    __tablename__ = "lots"

    id                   = Column(Integer, primary_key=True, index=True)
    batch_number         = Column(String, unique=True, index=True)
    batch_date           = Column(String)
    product_name         = Column(String)
    brand                = Column(String)
    oil_type             = Column(String)
    production_line      = Column(String)
    operator             = Column(String)
    batch_size           = Column(Integer)
    fill_volume_ml       = Column(Float)
    is_conform           = Column(Boolean)
    defect_type          = Column(String, nullable=True)
    defect_count         = Column(Integer)
    release_delay_hours  = Column(Float)
    oqd                  = Column(Boolean)
    drift_event          = Column(Boolean)


class AlerteDB(Base):
    """Table des alertes SPC générées automatiquement."""
    __tablename__ = "alertes"

    id             = Column(Integer, primary_key=True, index=True)
    batch_number   = Column(String)
    alert_date     = Column(String)
    alert_type     = Column(String)   # ex: "Dérive SPC", "Non-conformité"
    product_name   = Column(String)
    production_line = Column(String)
    fill_volume_ml = Column(Float)
    is_resolved    = Column(Boolean, default=False)
    resolved_by    = Column(String, nullable=True)


# ─────────────────────────────────────────────────────────────────────────────
# UTILITAIRES
# ─────────────────────────────────────────────────────────────────────────────

def get_db():
    """
    Générateur de session SQLAlchemy.
    Utilisé comme dépendance FastAPI (Depends).
    Garantit la fermeture de la session après chaque requête.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Crée toutes les tables si elles n'existent pas encore."""
    Base.metadata.create_all(bind=engine)
    print(f"[OK] Base de données initialisée → {DB_PATH}")