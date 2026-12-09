// Série 3 - Exercices 2 et 3 : état d'authentification.
// Exercice 3 : les deux fonctions consultent maintenant l'état global Redux,
// résultat de l'authentification. Elles prennent l'état en paramètre, ce qui
// permet de les utiliser directement comme sélecteurs : useSelector(isAuthentificated).
import { store } from "./store";

export function isAuthentificated(state = store.getState()) {
  return Boolean(state.auth.token);
}

export function whoIsAuthentificated(state = store.getState()) {
  return state.auth.user?.nomComplet ?? "Mon Compte";
}
