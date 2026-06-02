"""
models.py
QualityLab 4.0 — Schémas Pydantic
Définit la structure des données échangées via l'API REST.
Pydantic valide automatiquement les types à chaque requête.
"""

from pydantic import BaseModel
from typing import Optional


# ─────────────────────────────────────────────────────────────────────────────
# SCHÉMAS LOTS
# ─────────────────────────────────────────────────────────────────────────────

class LotBase(BaseModel):
    """Champs communs à la création et la lecture d'un lot."""
    batch_number:        str
    batch_date:          str
    product_name:        str
    brand:               str
    oil_type: Optional[str] = "EDP"
    production_line:     str
    operator:            str
    batch_size:          int
    fill_volume_ml:      float
    is_conform:          bool
    defect_type:         Optional[str] = None
    defect_count:        int
    release_delay_hours: float
    oqd:                 bool
    drift_event:         bool


class LotCreate(LotBase):
    """Schéma utilisé pour créer un nouveau lot (POST)."""
    pass


class LotRead(LotBase):
    """Schéma retourné par l'API (inclut l'id auto-généré)."""
    id: int

    class Config:
        from_attributes = True  # permet la conversion depuis SQLAlchemy


# ─────────────────────────────────────────────────────────────────────────────
# SCHÉMAS ALERTES
# ─────────────────────────────────────────────────────────────────────────────

class AlerteBase(BaseModel):
    """Champs communs à la création et la lecture d'une alerte."""
    batch_number:    str
    alert_date:      str
    alert_type:      str
    product_name:    str
    production_line: str
    fill_volume_ml:  float
    is_resolved:     bool = False
    resolved_by:     Optional[str] = None


class AlerteCreate(AlerteBase):
    """Schéma utilisé pour créer une alerte (POST)."""
    pass


class AlerteRead(AlerteBase):
    """Schéma retourné par l'API (inclut l'id auto-généré)."""
    id: int

    class Config:
        from_attributes = True


# ─────────────────────────────────────────────────────────────────────────────
# SCHÉMAS KPI (agrégats pour le dashboard)
# ─────────────────────────────────────────────────────────────────────────────

class KPISummary(BaseModel):
    """Résumé des KPIs qualité retourné par l'endpoint /kpis."""
    total_lots:          int
    taux_conformite:     float   # en pourcentage
    oqd_rate:            float   # en pourcentage
    avg_release_delay:   float   # en heures
    total_drift_events:  int
    total_alertes:       int