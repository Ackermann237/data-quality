"""
generate.py
Pipeline Étape 1 — QualityLab 4.0
Récupère des parfums réels via Fragella API (appels multiples optimisés),
sauvegarde en JSON local, puis génère des données qualité
simulées réalistes pour le labo L'Oréal Gauchy.
"""

import os
import json
import random
import requests
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from dotenv import load_dotenv

# ── Chargement de la clé API ──────────────────────────────────────────────────
load_dotenv()
API_KEY = os.getenv("FRAGELLA_API_KEY")

# ── Chemins fichiers ──────────────────────────────────────────────────────────
BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
RAW_JSON   = os.path.join(BASE_DIR, "fragrances_raw.json")
OUTPUT_CSV = os.path.join(BASE_DIR, "quality_data.csv")


# ─────────────────────────────────────────────────────────────────────────────
# ÉTAPE 1 : Récupération des parfums via Fragella API
# Plusieurs recherches par marque luxe → déduplication par nom
# Sauvegarde locale pour ne jamais rappeler l'API
# ─────────────────────────────────────────────────────────────────────────────
def fetch_fragrances() -> list:
    """
    Appelle l'API Fragella avec plusieurs termes de recherche luxe.
    Les clés JSON Fragella sont en PascalCase : "Name", "Brand", "OilType".
    Sauvegarde tout localement — ne rappelle jamais l'API ensuite.
    """
    # Si le cache local existe, on le relit directement
    if os.path.exists(RAW_JSON):
        print(f"[INFO] Fichier local trouvé → lecture de {RAW_JSON}")
        with open(RAW_JSON, "r", encoding="utf-8") as f:
            return json.load(f)

    # 5 marques luxe → ~5 parfums chacune = ~25 références
    search_terms   = ["Chanel", "Dior", "Givenchy", "Guerlain", "Lancome"]
    headers        = {"x-api-key": API_KEY}
    all_fragrances = []
    seen_names     = set()

    for term in search_terms:
        print(f"[INFO] Recherche : {term}...")
        url      = "https://api.fragella.com/api/v1/fragrances"
        response = requests.get(url, headers=headers, params={"search": term, "limit": 5})

        if response.status_code != 200:
            print(f"[WARN] Erreur {response.status_code} pour '{term}' → ignoré")
            continue

        data    = response.json()
        # Fragella renvoie une liste directement ou un dict avec clé "data"
        results = data if isinstance(data, list) else data.get("data", [])

        for fragrance in results:
            # CORRECTION : clés en PascalCase côté Fragella
            name = fragrance.get("Name", "")
            if name and name not in seen_names:
                seen_names.add(name)
                all_fragrances.append(fragrance)

    # Sauvegarde locale — on ne rappellera plus jamais l'API
    with open(RAW_JSON, "w", encoding="utf-8") as f:
        json.dump(all_fragrances, f, ensure_ascii=False, indent=2)

    print(f"[OK] {len(all_fragrances)} parfums sauvegardés dans {RAW_JSON}")
    return all_fragrances


# ─────────────────────────────────────────────────────────────────────────────
# ÉTAPE 2 : Génération des données qualité simulées
# Pour chaque parfum, on simule 30 jours de contrôles qualité labo
# KPIs cibles : conformité 96-98%, OQD ~94%, dérives SPC crédibles
# ─────────────────────────────────────────────────────────────────────────────
def generate_quality_data(fragrances: list) -> pd.DataFrame:
    """
    Simule des données de contrôle qualité réalistes.
    Chaque parfum génère 30 lots (1 par jour) avec mesures SPC,
    conformité, défauts, délais de libération et OQD.
    """
    random.seed(42)
    np.random.seed(42)

    records    = []
    start_date = datetime.now() - timedelta(days=30)

    # Opérateurs fictifs du labo Gauchy
    operators = [
        "M. Dupont", "Mme. Laurent", "M. Mbaye",
        "Mme. Chen", "M. Martin"
    ]

    # Lignes de production de l'usine Gauchy
    production_lines = ["Ligne A", "Ligne B", "Ligne C", "Ligne D"]

    # Types de défauts qualité observés en labo parfums luxe
    defect_types = [
        "Dosage hors tolérance",
        "Bouchon défectueux",
        "Étiquetage incorrect",
        "Fuite flacon",
        "Couleur non conforme",
        "Odeur non conforme",
    ]

    for fragrance in fragrances:
        # CORRECTION : clés PascalCase Fragella
        product_name = fragrance.get("Name",    "Unknown")
        brand        = fragrance.get("Brand",   "Unknown")
        oil_type     = fragrance.get("OilType", "EDP")

        # 30 jours de lots pour ce parfum
        for day_offset in range(30):
            batch_date = start_date + timedelta(days=day_offset)

            # Numéro de lot format industriel L'Oréal
            batch_number = (
                f"LOT-{batch_date.strftime('%Y%m%d')}-{random.randint(100, 999)}"
            )

            # Taille de lot réaliste (usine 400k parfums/jour, ~4 lignes)
            batch_size = random.randint(800, 2500)

            # ── Simulation SPC : mesure de remplissage (spec 100ml ± 2ml) ────
            # ~5% des lots présentent une dérive progressive
            drift_event      = random.random() < 0.05
            fill_volume_mean = (
                random.uniform(96.0, 98.5) if drift_event
                else random.uniform(99.5, 100.5)
            )
            fill_volume = round(np.random.normal(fill_volume_mean, 0.8), 2)

            # ── Conformité : 96-98% des lots conformes ────────────────────────
            is_conform   = random.random() < random.uniform(0.96, 0.98)
            defect       = None if is_conform else random.choice(defect_types)
            defect_count = (
                0 if is_conform
                else random.randint(1, max(1, int(batch_size * 0.04)))
            )

            # ── Délai de libération labo (heures) ─────────────────────────────
            # Distribution normale centrée sur 18h, bornée [4h, 48h]
            release_delay_hours = round(np.random.normal(18, 4), 1)
            release_delay_hours = max(4.0, min(48.0, release_delay_hours))

            # ── OQD : lot conforme ET libéré en moins de 24h ──────────────────
            oqd = is_conform and release_delay_hours < 24

            records.append({
                "batch_number":        batch_number,
                "batch_date":          batch_date.strftime("%Y-%m-%d"),
                "product_name":        product_name,
                "brand":               brand,
                "oil_type":            oil_type,
                "production_line":     random.choice(production_lines),
                "operator":            random.choice(operators),
                "batch_size":          batch_size,
                "fill_volume_ml":      fill_volume,
                "is_conform":          is_conform,
                "defect_type":         defect,
                "defect_count":        defect_count,
                "release_delay_hours": release_delay_hours,
                "oqd":                 oqd,
                "drift_event":         drift_event,
            })

    df = pd.DataFrame(records)
    df.to_csv(OUTPUT_CSV, index=False, encoding="utf-8")
    print(f"[OK] {len(df)} lignes générées → {OUTPUT_CSV}")
    return df


# ─────────────────────────────────────────────────────────────────────────────
# ÉTAPE 3 : Validation des KPIs
# ─────────────────────────────────────────────────────────────────────────────
def print_kpi_summary(df: pd.DataFrame):
    """
    Affiche un résumé des KPIs pour valider la crédibilité des données.
    Cibles L'Oréal : conformité 96-98%, OQD ~94%, délai < 24h.
    """
    total       = len(df)
    conformity  = df["is_conform"].mean() * 100
    oqd_rate    = df["oqd"].mean() * 100
    avg_delay   = df["release_delay_hours"].mean()
    drift_count = df["drift_event"].sum()
    products    = df["product_name"].nunique()

    print("\n" + "=" * 52)
    print("        RÉSUMÉ KPIs — QualityLab 4.0")
    print("=" * 52)
    print(f"  Parfums distincts   : {products}")
    print(f"  Lots générés        : {total}")
    print(f"  Taux conformité     : {conformity:.1f}%  (cible : 96-98%)")
    print(f"  OQD                 : {oqd_rate:.1f}%   (cible : ~94%)")
    print(f"  Délai moyen labo    : {avg_delay:.1f}h  (cible : <24h)")
    print(f"  Dérives SPC         : {drift_count} lots")
    print("=" * 52)

    # Répartition des défauts (utile pour le Pareto Power BI)
    defects = df[df["defect_type"].notna()]["defect_type"].value_counts()
    if not defects.empty:
        print("\n  Top défauts (Pareto) :")
        for defect, count in defects.items():
            print(f"    • {defect:<30} {count} lots")
    print()


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    fragrances = fetch_fragrances()
    df         = generate_quality_data(fragrances)
    print_kpi_summary(df)