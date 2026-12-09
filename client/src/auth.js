// Série 3 - Exercice 2 : état d'authentification utilisé pour générer le menu.
// Pour le moment ces fonctions rendent des valeurs fixes ; à l'exercice 3 elles
// liront l'état global Redux (résultat de l'authentification).

export function isAuthentificated() {
  return true; // mettre false pour tester le bouton like grisé
}

export function whoIsAuthentificated() {
  return "Mon Compte";
}
