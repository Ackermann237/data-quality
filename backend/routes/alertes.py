"""
routes/alertes.py
QualityLab 4.0 — Endpoints pour les alertes SPC
Détection automatique des dérives + gestion des alertes
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime

from database import get_db, LotDB, AlerteDB
from models import AlerteRead

router = APIRouter(prefix="/alertes", tags=["Alertes SPC"])


# ─────────────────────────────────────────────────────────────────────────────
# GET /alertes — Liste toutes les alertes
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/", response_model=List[AlerteRead])
def get_alertes(
    is_resolved: bool    = Query(False, description="Afficher les alertes résolues"),
    limit:       int     = Query(50,    description="Nombre max de résultats"),
    db:          Session = Depends(get_db)
):
    """Retourne les alertes actives (non résolues par défaut)."""
    return (
        db.query(AlerteDB)
        .filter(AlerteDB.is_resolved == is_resolved)
        .order_by(AlerteDB.alert_date.desc())
        .limit(limit)
        .all()
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /alertes/detecter — Détecte et crée les alertes depuis les lots
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/detecter")
def detecter_alertes(db: Session = Depends(get_db)):
    """
    Parcourt tous les lots et crée une alerte pour chaque dérive SPC
    ou non-conformité qui n'a pas encore d'alerte associée.
    Appelé automatiquement au démarrage ou via le scheduler.
    """
    # Lots avec dérive SPC non encore alertés
    lots_derives = (
        db.query(LotDB)
        .filter(LotDB.drift_event == True)
        .all()
    )

    # Lots non conformes non encore alertés
    lots_nc = (
        db.query(LotDB)
        .filter(LotDB.is_conform == False)
        .all()
    )

    created = 0

    for lot in lots_derives:
        # Vérifie si une alerte existe déjà pour ce lot
        exists = db.query(AlerteDB).filter(
            AlerteDB.batch_number == lot.batch_number,
            AlerteDB.alert_type   == "Dérive SPC"
        ).first()

        if not exists:
            alerte = AlerteDB(
                batch_number    = lot.batch_number,
                alert_date      = datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                alert_type      = "Dérive SPC",
                product_name    = lot.product_name,
                production_line = lot.production_line,
                fill_volume_ml  = lot.fill_volume_ml,
                is_resolved     = False,
            )
            db.add(alerte)
            created += 1

    for lot in lots_nc:
        exists = db.query(AlerteDB).filter(
            AlerteDB.batch_number == lot.batch_number,
            AlerteDB.alert_type   == "Non-conformité"
        ).first()

        if not exists:
            alerte = AlerteDB(
                batch_number    = lot.batch_number,
                alert_date      = datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                alert_type      = "Non-conformité",
                product_name    = lot.product_name,
                production_line = lot.production_line,
                fill_volume_ml  = lot.fill_volume_ml,
                is_resolved     = False,
            )
            db.add(alerte)
            created += 1

    db.commit()
    return {"message": f"{created} nouvelles alertes créées"}


# ─────────────────────────────────────────────────────────────────────────────
# PATCH /alertes/{id}/resoudre — Marque une alerte comme résolue
# ─────────────────────────────────────────────────────────────────────────────
@router.patch("/{alerte_id}/resoudre")
def resoudre_alerte(
    alerte_id:   int,
    resolved_by: str     = Query(..., description="Nom de l'opérateur"),
    db:          Session = Depends(get_db)
):
    """Marque une alerte comme résolue avec le nom de l'opérateur."""
    alerte = db.query(AlerteDB).filter(AlerteDB.id == alerte_id).first()
    if not alerte:
        raise HTTPException(status_code=404, detail="Alerte introuvable")

    alerte.is_resolved = True
    alerte.resolved_by = resolved_by
    db.commit()
    return {"message": f"Alerte {alerte_id} résolue par {resolved_by}"}


# ─────────────────────────────────────────────────────────────────────────────
# GET /alertes/stats — Statistiques des alertes
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/stats")
def get_alertes_stats(db: Session = Depends(get_db)):
    """Retourne les statistiques des alertes pour le dashboard."""
    total      = db.query(func.count(AlerteDB.id)).scalar() or 0
    actives    = db.query(func.count(AlerteDB.id)).filter(AlerteDB.is_resolved == False).scalar() or 0
    resolues   = db.query(func.count(AlerteDB.id)).filter(AlerteDB.is_resolved == True).scalar() or 0
    derives    = db.query(func.count(AlerteDB.id)).filter(AlerteDB.alert_type == "Dérive SPC").scalar() or 0
    nc         = db.query(func.count(AlerteDB.id)).filter(AlerteDB.alert_type == "Non-conformité").scalar() or 0

    return {
        "total":            total,
        "actives":          actives,
        "resolues":         resolues,
        "derives_spc":      derives,
        "non_conformites":  nc,
    }