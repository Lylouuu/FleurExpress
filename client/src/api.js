// Série 3 - Exercice 3 - Q3 : fetchData / postData ajoutent l'en-tête
// Authorization avec le JWT s'il est présent dans l'état Redux, sinon rien.
import { store, deconnecte } from "./store";

function entetes(supplementaires = {}) {
  const { token } = store.getState().auth;
  return token ? { ...supplementaires, Authorization: `Bearer ${token}` } : supplementaires;
}

async function requete(url, options = {}) {
  const avecJeton = Boolean(store.getState().auth.token);
  const rep = await fetch(url, { ...options, headers: entetes(options.headers) });
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) {
    // JWT expiré ou révoqué : on se déconnecte côté front
    if (rep.status === 401 && avecJeton && url !== "/api/user") {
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
