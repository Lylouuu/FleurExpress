// Série 3 - Exercices 2, 3 et 4 : état d'authentification.
// Les fonctions consultent l'état global Redux, alimenté lors du login
// et restauré au chargement de l'application via GET /api/user/me (cookie httpOnly).
import { store } from "./store";

export function isAuthentificated(state = store.getState()) {
  return Boolean(state.auth.user);
}

export function whoIsAuthentificated(state = store.getState()) {
  return state.auth.user?.nomComplet ?? "Mon Compte";
}

export function userRole(state = store.getState()) {
  return state.auth.role ?? state.auth.user?.role ?? null;
}
