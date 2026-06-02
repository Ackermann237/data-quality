"""
routes/lots.py
QualityLab 4.0 — Endpoints REST pour les lots de production
CRUD complet : liste, détail, création, KPIs agrégés
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional

from database import get_db, LotDB
from models import LotCreate, LotRead, KPISummary

router = APIRouter(prefix="/lots", tags=["Lots de production"])


# ─────────────────────────────────────────────────────────────────────────────
# GET /lots — Liste tous les lots avec filtres optionnels
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[LotRead])
def get_lots(
    skip:            int            = Query(0,    description="Pagination : offset"),
    limit:           int            = Query(100,  description="Pagination : nombre max"),
    brand:           Optional[str]  = Query(None, description="Filtrer par marque"),
    production_line: Optional[str]  = Query(None, description="Filtrer par ligne"),
    is_conform:      Optional[bool] = Query(None, description="Filtrer par conformité"),
    db:              Session        = Depends(get_db)
):
    """
    Retourne la liste des lots avec filtres optionnels.
    Utilisé par le frontend pour afficher l'historique des contrôles.
    """
    query = db.query(LotDB)

    if brand:
        query = query.filter(LotDB.brand == brand)
    if production_line:
        query = query.filter(LotDB.production_line == production_line)
    if is_conform is not None:
        query = query.filter(LotDB.is_conform == is_conform)

    return query.order_by(LotDB.batch_date.desc()).offset(skip).limit(limit).all()


# ─────────────────────────────────────────────────────────────────────────────
# GET /lots/{batch_number} — Détail d'un lot
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/{batch_number}", response_model=LotRead)
def get_lot(batch_number: str, db: Session = Depends(get_db)):
    """Retourne le détail d'un lot par son numéro."""
    lot = db.query(LotDB).filter(LotDB.batch_number == batch_number).first()
    if not lot:
        raise HTTPException(status_code=404, detail=f"Lot {batch_number} introuvable")
    return lot


# ─────────────────────────────────────────────────────────────────────────────
# POST /lots — Crée un nouveau lot (saisie opérateur)
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/", response_model=LotRead, status_code=201)
def create_lot(lot: LotCreate, db: Session = Depends(get_db)):
    """
    Crée un nouveau lot de production.
    Appelé par l'interface opérateur React lors d'une saisie.
    """
    # Vérifie que le numéro de lot n'existe pas déjà
    existing = db.query(LotDB).filter(LotDB.batch_number == lot.batch_number).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Le lot {lot.batch_number} existe déjà"
        )

    db_lot = LotDB(**lot.model_dump())
    db.add(db_lot)
    db.commit()
    db.refresh(db_lot)
    return db_lot


# ─────────────────────────────────────────────────────────────────────────────
# GET /lots/kpis/summary — KPIs agrégés pour le dashboard
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/kpis/summary", response_model=KPISummary)
def get_kpi_summary(db: Session = Depends(get_db)):
    """
    Calcule et retourne les KPIs qualité agrégés.
    Utilisé par Power BI et le dashboard React.
    """
    total       = db.query(func.count(LotDB.id)).scalar() or 0
    conformes   = db.query(func.count(LotDB.id)).filter(LotDB.is_conform == True).scalar() or 0
    oqd_ok      = db.query(func.count(LotDB.id)).filter(LotDB.oqd == True).scalar() or 0
    avg_delay   = db.query(func.avg(LotDB.release_delay_hours)).scalar() or 0.0
    drifts      = db.query(func.count(LotDB.id)).filter(LotDB.drift_event == True).scalar() or 0

    return KPISummary(
        total_lots         = total,
        taux_conformite    = round((conformes / total * 100) if total > 0 else 0, 2),
        oqd_rate           = round((oqd_ok / total * 100) if total > 0 else 0, 2),
        avg_release_delay  = round(float(avg_delay), 2),
        total_drift_events = drifts,
        total_alertes      = 0  # mis à jour par la route alertes
    )