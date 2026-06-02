/**
 * api.js
 * QualityLab 4.0 — Client API
 * Centralise tous les appels vers le backend FastAPI.
 * Chaque fonction correspond à un endpoint REST.
 */

import axios from "axios";

// ── Base URL du backend FastAPI ───────────────────────────────────────────────
const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
  headers: { "Content-Type": "application/json" },
});

// ─────────────────────────────────────────────────────────────────────────────
// LOTS
// ─────────────────────────────────────────────────────────────────────────────

/** Récupère la liste des lots avec filtres optionnels */
export const getLots = (params = {}) =>
  API.get("/lots/", { params }).then((r) => r.data);

/** Récupère les KPIs agrégés */
export const getKPIs = () =>
  API.get("/lots/kpis/summary").then((r) => r.data);

/** Crée un nouveau lot (saisie opérateur) */
export const createLot = (lot) =>
  API.post("/lots/", lot).then((r) => r.data);

// ─────────────────────────────────────────────────────────────────────────────
// CONTRÔLES
// ─────────────────────────────────────────────────────────────────────────────

/** Récupère les lots non conformes */
export const getNonConformes = () =>
  API.get("/controles/non-conformes").then((r) => r.data);

/** Récupère les données Pareto des défauts */
export const getPareto = () =>
  API.get("/controles/pareto").then((r) => r.data);

/** Récupère les données SPC pour les cartes de contrôle */
export const getSPC = (line = null) =>
  API.get("/controles/spc", { params: line ? { production_line: line } : {} })
    .then((r) => r.data);

/** Récupère la conformité par ligne de production */
export const getConformiteParLigne = () =>
  API.get("/controles/par-ligne").then((r) => r.data);

// ─────────────────────────────────────────────────────────────────────────────
// ALERTES
// ─────────────────────────────────────────────────────────────────────────────

/** Récupère les alertes actives */
export const getAlertes = () =>
  API.get("/alertes/", { params: { is_resolved: false } }).then((r) => r.data);

/** Déclenche la détection automatique des dérives */
export const detecterAlertes = () =>
  API.post("/alertes/detecter").then((r) => r.data);

/** Marque une alerte comme résolue */
export const resoudreAlerte = (id, resolvedBy) =>
  API.patch(`/alertes/${id}/resoudre`, null, {
    params: { resolved_by: resolvedBy },
  }).then((r) => r.data);

/** Récupère les statistiques des alertes */
export const getAlertesStats = () =>
  API.get("/alertes/stats").then((r) => r.data);