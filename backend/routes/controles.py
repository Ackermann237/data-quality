"""
routes/controles.py
QualityLab 4.0 — Endpoints pour les contrôles qualité
Récupère les lots non conformes, les défauts (Pareto), les dérives SPC
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
import sqlalchemy
from database import get_db, LotDB

router = APIRouter(prefix="/controles", tags=["Contrôles qualité"])


# ─────────────────────────────────────────────────────────────────────────────
# GET /controles/non-conformes — Lots non conformes
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/non-conformes")
def get_non_conformes(
    limit: int           = Query(50, description="Nombre max de résultats"),
    brand: Optional[str] = Query(None, description="Filtrer par marque"),
    db:    Session       = Depends(get_db)
):
    """
    Retourne les lots non conformes triés par date décroissante.
    Utilisé pour le suivi qualité et le rapport A3.
    """
    query = db.query(LotDB).filter(LotDB.is_conform == False)
    if brand:
        query = query.filter(LotDB.brand == brand)
    return query.order_by(LotDB.batch_date.desc()).limit(limit).all()


# ─────────────────────────────────────────────────────────────────────────────
# GET /controles/pareto — Analyse Pareto des défauts
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/pareto")
def get_pareto(db: Session = Depends(get_db)):
    """
    Retourne le comptage des défauts par type, trié par fréquence.
    Données prêtes pour le graphique Pareto Power BI.
    """
    results = (
        db.query(LotDB.defect_type, func.count(LotDB.id).label("count"))
        .filter(LotDB.defect_type.isnot(None))
        .group_by(LotDB.defect_type)
        .order_by(func.count(LotDB.id).desc())
        .all()
    )

    total_defects = sum(r.count for r in results)
    pareto        = []
    cumulative    = 0

    for r in results:
        cumulative += r.count
        pareto.append({
            "defect_type":        r.defect_type,
            "count":              r.count,
            "percentage":         round(r.count / total_defects * 100, 1) if total_defects > 0 else 0,
            "cumulative_percent": round(cumulative / total_defects * 100, 1) if total_defects > 0 else 0,
        })

    return {"total_defects": total_defects, "pareto": pareto}


# ─────────────────────────────────────────────────────────────────────────────
# GET /controles/spc — Données SPC pour cartes de contrôle
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/spc")
def get_spc_data(
    production_line: Optional[str] = Query(None, description="Filtrer par ligne"),
    db:              Session        = Depends(get_db)
):
    """
    Retourne les mesures de remplissage pour les cartes de contrôle SPC.
    Inclut les limites de contrôle (UCL/LCL) calculées dynamiquement.
    Spec : 100ml ± 2ml → LSL=98, USL=102
    """
    query = db.query(
        LotDB.batch_date,
        LotDB.batch_number,
        LotDB.fill_volume_ml,
        LotDB.drift_event,
        LotDB.production_line
    )
    if production_line:
        query = query.filter(LotDB.production_line == production_line)

    rows = query.order_by(LotDB.batch_date).all()

    # Calcul des limites de contrôle
    volumes = [r.fill_volume_ml for r in rows]
    mean    = sum(volumes) / len(volumes) if volumes else 100.0
    import statistics
    std     = statistics.stdev(volumes) if len(volumes) > 1 else 0.8

    return {
        "spec_target": 100.0,
        "usl":         102.0,   # Upper Spec Limit
        "lsl":         98.0,    # Lower Spec Limit
        "ucl":         round(mean + 3 * std, 3),  # Upper Control Limit (3σ)
        "lcl":         round(mean - 3 * std, 3),  # Lower Control Limit (3σ)
        "mean":        round(mean, 3),
        "data": [
            {
                "batch_date":    r.batch_date,
                "batch_number":  r.batch_number,
                "fill_volume_ml": r.fill_volume_ml,
                "drift_event":   r.drift_event,
                "production_line": r.production_line,
            }
            for r in rows
        ]
    }


# ─────────────────────────────────────────────────────────────────────────────
# GET /controles/par-ligne — Conformité par ligne de production
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/par-ligne")
def get_conformite_par_ligne(db: Session = Depends(get_db)):
    """
    Retourne le taux de conformité par ligne de production.
    Utile pour identifier les lignes problématiques.
    """
    results = (
        db.query(
            LotDB.production_line,
            func.count(LotDB.id).label("total"),
            func.sum(func.cast(LotDB.is_conform, sqlalchemy.Integer)).label("conformes")
        )
        .group_by(LotDB.production_line)
        .all()
    )

    return [
        {
            "production_line": r.production_line,
            "total":           r.total,
            "conformes":       r.conformes,
            "taux_conformite": round((r.conformes / r.total * 100) if r.total > 0 else 0, 2)
        }
        for r in results
    ]