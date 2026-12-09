// Lecture / écriture du tableau des bouquets dans localStorage (Q2).
// try/catch : localStorage peut être indisponible (navigation privée, etc.).
export const CLE = "mesBouquets";

export function lireBouquets() {
  try {
    const texte = localStorage.getItem(CLE);
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

export function enregistrerBouquets(bouquets) {
  try {
    localStorage.setItem(CLE, JSON.stringify(bouquets));
  } catch {
    /* stockage indisponible : on garde seulement l'état React */
  }
}
