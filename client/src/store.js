// Série 3 - Exercice 3 : état global Redux
//  - auth   : résultat de l'authentification (JWT, utilisateur, likes)
//  - panier : bouquets choisis avant l'achat
import { configureStore, createSlice } from "@reduxjs/toolkit";

const CLE = "fleurs-etat";
const authVide = { token: null, user: null, likes: {}, mesLikes: [] };

const authSlice = createSlice({
  name: "auth",
  initialState: authVide,
  reducers: {
    // Réponse positive de POST /api/user
    connecte: (state, { payload }) => ({
      token: payload.token,
      user: payload.user,
      likes: payload.likes ?? {},
      mesLikes: payload.mesLikes ?? [],
    }),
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

// Conservation de l'état dans localStorage (on reste connecté après un rechargement)
function charger() {
  try {
    return JSON.parse(localStorage.getItem(CLE)) ?? undefined;
  } catch {
    return undefined;
  }
}

export const store = configureStore({
  reducer: { auth: authSlice.reducer, panier: panierSlice.reducer },
  preloadedState: charger(),
});

store.subscribe(() => {
  try {
    const { auth, panier } = store.getState();
    localStorage.setItem(CLE, JSON.stringify({ auth, panier }));
  } catch {
    /* stockage indisponible */
  }
});
