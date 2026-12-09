// Petit utilitaire fetch -> JSON, avec message d'erreur du serveur.
export async function api(url, options = {}) {
  const rep = await fetch(url, options);
  const data = await rep.json().catch(() => ({}));
  if (!rep.ok) {
    // Session expirée ou perdue côté serveur : on prévient App (sauf mauvais mot de passe au login)
    if (rep.status === 401 && url !== "/api/auth/login") {
      window.dispatchEvent(new Event("session-perdue"));
    }
    const erreur = new Error(data.erreur || `Erreur ${rep.status}`);
    erreur.status = rep.status;
    throw erreur;
  }
  return data;
}

export const json = (method, body) => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const prixDA = (n) => `${Number(n).toLocaleString("fr-FR")} DA`;
