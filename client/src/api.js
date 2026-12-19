// Série 3 - Exercices 3 & 4 : requêtes HTTP avec credentials: "include"
// pour que le navigateur envoie et reçoive automatiquement le cookie httpOnly JWT.
import { store, deconnecte } from "./store";

const ROUTES_AUTH = new Set(["/api/user", "/api/user/login", "/api/user/me"]);

async function requete(url, options = {}) {
  const etaitConnecte = Boolean(store.getState().auth.user);
  const rep = await fetch(url, {
    ...options,
    credentials: "include",
    headers: options.headers,
  });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) {
    // Cookie expiré ou révoqué : on se déconnecte côté front
    if (rep.status === 401 && etaitConnecte && !ROUTES_AUTH.has(url)) {
      store.dispatch(deconnecte());
      window.dispatchEvent(new Event("session-perdue"));
    }
    const erreur = new Error(data.erreur || `Erreur ${rep.status}`);
    erreur.status = rep.status;
    throw erreur;
  }
  return data;
}

// GET (ou DELETE avec method)
export function fetchData(url, method = "GET") {
  return requete(url, { method });
}

// POST / PUT avec un corps JSON
export function postData(url, body = {}, method = "POST") {
  return requete(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Envoi d'un formulaire avec fichier (image du back-office)
export function postFormulaire(url, formData) {
  return requete(url, { method: "POST", body: formData });
}

export const prixDA = (n) => `${Number(n).toLocaleString("fr-FR")} DA`;
