// Série 3 - Exercices 3 & 4 : état global Redux
//  - auth   : utilisateur courant (id, login, nomComplet, role), likes (rechargé via /api/user/me et cookie httpOnly)
//  - panier : bouquets choisis avant l'achat (seul le panier est conservé dans localStorage)
import { configureStore, createSlice } from "@reduxjs/toolkit";

const CLE_PANIER = "fleurs-panier";
const authVide = { user: null, role: null, likes: {}, mesLikes: [] };

const authSlice = createSlice({
  name: "auth",
  initialState: authVide,
  reducers: {
    // Réponse positive de POST /api/user ou GET /api/user/me
    connecte: (state, { payload }) => {
      const user = payload.user ?? {
        id: payload.id,
        login: payload.login,
        nomComplet: payload.nomComplet,
        role: payload.role,
      };
      const role = payload.role ?? user?.role ?? null;
      return {
        user: { ...user, role },
        role,
        likes: payload.likes ?? {},
        mesLikes: payload.mesLikes ?? [],
      };
    },
    deconnecte: () => authVide,
    // Après un like / unlike : nombre de likes et bouquets likés à jour
    likeMisAJour: (state, { payload: { id, nbLikes, likeParMoi } }) => {
      state.likes[id] = nbLikes;
      state.mesLikes = state.mesLikes.filter((b) => b !== id);
      if (likeParMoi) state.mesLikes.push(id);
    },
  },
});

const panierSlice = createSlice({
  name: "panier",
  initialState: { lignes: [] },
  reducers: {
    ajouter: (state, { payload: b }) => {
      const ligne = state.lignes.find((l) => l.bouquetId === b.id);
      if (ligne) ligne.quantite += 1;
      else state.lignes.push({ bouquetId: b.id, nom: b.nom, prix: b.prix, image: b.image, quantite: 1 });
    },
    changerQuantite: (state, { payload: { bouquetId, quantite } }) => {
      const ligne = state.lignes.find((l) => l.bouquetId === bouquetId);
      if (ligne) ligne.quantite = Math.max(1, quantite);
    },
    retirer: (state, { payload: bouquetId }) => {
      state.lignes = state.lignes.filter((l) => l.bouquetId !== bouquetId);
    },
    vider: (state) => {
      state.lignes = [];
    },
  },
});

export const { connecte, deconnecte, likeMisAJour } = authSlice.actions;
export const { ajouter, changerQuantite, retirer, vider } = panierSlice.actions;

// Exercice 4 - Q5 : le JWT n'est plus stocké dans localStorage (cookie httpOnly uniquement).
// Seul le panier est restauré depuis localStorage.
function chargerPanier() {
  try {
    const brut = localStorage.getItem(CLE_PANIER);
    if (brut) return { panier: JSON.parse(brut) };
    const ancien = localStorage.getItem("fleurs-etat");
    if (ancien) {
      const parsed = JSON.parse(ancien);
      if (parsed?.panier) return { panier: parsed.panier };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export const store = configureStore({
  reducer: { auth: authSlice.reducer, panier: panierSlice.reducer },
  preloadedState: chargerPanier(),
});

store.subscribe(() => {
  try {
    const { panier } = store.getState();
    localStorage.setItem(CLE_PANIER, JSON.stringify(panier));
  } catch {
    /* stockage indisponible */
  }
});
