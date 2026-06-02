<div align="center">

# QualityLab 4.0

### Système de Pilotage Digital du Laboratoire Qualité
**Industrie 4.0 appliquée au contrôle qualité des parfums luxe**

*Simulation — Usine L'Oréal Gauchy*

[![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![Power BI](https://img.shields.io/badge/Power_BI-F2C811?logo=powerbi&logoColor=black)](https://powerbi.microsoft.com/)

</div>

---

## À propos du projet

**QualityLab 4.0** est un système complet qui digitalise de bout en bout le laboratoire qualité d'une usine de parfums luxe, en appliquant les principes de l'**industrie 4.0**.

Le projet a été conçu dans le cadre d'une candidature à une alternance **Ingénieur Performance** à l'usine L'Oréal de Gauchy (usine produisant ~400 000 parfums/jour, 600+ références luxe).

Il remplace le papier du laboratoire par un système numérique, connecté et automatisé : de la donnée brute jusqu'à la décision managériale, en passant par la saisie opérateur et la détection automatique des anomalies.

> **Note** : il s'agit d'une simulation réaliste. Les parfums sont réels (récupérés via API), mais les données qualité sont générées par un pipeline Python avec des KPIs industriels crédibles. Aucune donnée confidentielle L'Oréal n'est utilisée.

---

## Aperçu

| Module | Description |
|--------|-------------|
| **Dashboard React** | Interface temps réel : KPIs, Pareto, carte SPC |
| **Saisie opérateur** | Formulaire tablette qui remplace le papier labo |
| **Centre d'alertes** | Détection et gestion des dérives qualité |
| **Dashboard Power BI** | 4 pages d'analyse managériale |
| **Alertes email** | Notifications automatiques des dérives (smtplib) |

---

## Architecture technique

```
┌─────────────────────────────────────────────────────────────┐
│                      API Fragella (parfums réels)            │
└────────────────────────────┬────────────────────────────────┘
                             │
                ┌────────────▼─────────────┐
                │   Pipeline Python         │   NumPy · Pandas
                │   (generate.py)           │   → 750 lots simulés
                └────────────┬─────────────┘
                             │
                ┌────────────▼─────────────┐
                │   Base SQLite             │   source unique de vérité
                └────────────┬─────────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
┌─────────▼────────┐ ┌───────▼────────┐ ┌───────▼─────────┐
│  Backend FastAPI │ │  Alertes Python │ │   Power BI       │
│  (API REST)      │ │  (smtplib)      │ │   (4 pages)      │
└─────────┬────────┘ └────────────────┘ └─────────────────┘
          │
┌─────────▼────────┐
│  Frontend React  │   Dashboard · Lots · Saisie · Alertes
└──────────────────┘
```

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Données source | API Fragella + Python (requests) |
| Génération | Python · NumPy · Pandas |
| Base de données | SQLite + SQLAlchemy |
| Backend API | FastAPI |
| Frontend | React + Vite |
| KPIs / Dashboard | Power BI Desktop (mesures DAX) |
| Alertes | Python · smtplib (Gmail) |

---

## Indicateurs clés (résultats)

| Indicateur | Valeur | Cible |
|------------|--------|-------|
| Taux de conformité | 96,8 % | 96–98 % |
| OQD (On Quality Delivery) | 88,5 % | ~94 % |
| Délai moyen de libération | 18,2 h | < 24 h |
| Dérives SPC détectées | 33 lots | < 40 |
| Lots analysés | 750 | — |
| Parfums luxe référencés | 25 | — |

---

## Structure du projet

```
qualitylab-loreal/
├── backend/
│   ├── main.py              # Application FastAPI · endpoints REST
│   ├── database.py          # Connexion SQLite + tables SQLAlchemy
│   ├── models.py            # Schémas Pydantic
│   ├── alertes_auto.py      # Détection dérives + email automatique
│   ├── routes/
│   │   ├── lots.py          # CRUD lots + KPIs
│   │   ├── controles.py     # Pareto, SPC, conformité par ligne
│   │   └── alertes.py       # Détection & gestion des alertes
│   └── data/
│       ├── generate.py      # Pipeline : API parfums → données qualité
│       └── qualitylab.db    # Base SQLite
│
├── frontend/
│   └── src/
│       ├── api.js           # Client API (axios)
│       ├── App.jsx          # Routing
│       ├── components/
│       │   └── Navbar.jsx
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Lots.jsx
│           ├── Saisie.jsx
│           └── Alertes.jsx
│
├── powerbi/
│   └── qualitylab.pbix      # Dashboard 4 pages
│
└── README.md
```

---

## Installation et lancement

### Prérequis
- Python 3.10+
- Node.js 18+
- Une clé API [Fragella](https://api.fragella.com) (plan gratuit)
- Un mot de passe d'application Gmail (pour les alertes)

### 1. Cloner le dépôt
```bash
git clone https://github.com/VOTRE-USERNAME/qualitylab-loreal.git
cd qualitylab-loreal
```

### 2. Configurer l'environnement
Créer un fichier `.env` à la racine :
```
FRAGELLA_API_KEY=votre_cle_fragella
GMAIL_USER=votre.email@gmail.com
GMAIL_APP_PASSWORD=votre_mot_de_passe_application
ALERT_RECIPIENT=votre.email@gmail.com
```

### 3. Backend
```bash
python -m venv venv
source venv/bin/activate          # Windows : venv\Scripts\activate
pip install -r requirements.txt

# Générer les données
python backend/data/generate.py

# Lancer l'API
cd backend
uvicorn main:app --reload
```
L'API est accessible sur `http://127.0.0.1:8000` — documentation Swagger sur `/docs`.

### 4. Frontend
```bash
cd frontend
npm install
npm run dev
```
L'application est accessible sur `http://localhost:5173`.

### 5. Alertes automatiques
```bash
# Test unique
python backend/alertes_auto.py --once

# Mode surveillance continue
python backend/alertes_auto.py
```

---

## Méthodes qualité mises en œuvre

- **SPC (Statistical Process Control)** — cartes de contrôle avec limites UCL/LCL pour surveiller le volume de remplissage
- **Analyse de Pareto** — priorisation des défauts selon la loi des 80/20
- **OQD (On Quality Delivery)** — indicateur combinant conformité et respect des délais
- **Détection préventive** — alertes automatiques avant qu'une dérive devienne une non-conformité

---

## Auteur

**André Amougou**
Candidature — Alternance Ingénieur Performance (M1/M2) · Rentrée septembre 2026

---

<div align="center">
<sub>Projet réalisé à des fins de démonstration de compétences. Non affilié officiellement à L'Oréal.</sub>
</div>
