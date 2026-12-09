import { useEffect, useState } from "react";
import Menu from "./components/Menu.jsx";
import Accueil from "./pages/Accueil.jsx";
import Connexion from "./pages/Connexion.jsx";
import Backoffice from "./pages/Backoffice.jsx";
import { api } from "./api.js";

// Navigation simple par le hash de l'URL : #/  #/connexion  #/backoffice
function useHash() {
  const [hash, setHash] = useState(location.hash || "#/");
  useEffect(() => {
    const maj = () => setHash(location.hash || "#/");
    window.addEventListener("hashchange", maj);
    return () => window.removeEventListener("hashchange", maj);
  }, []);
  return hash;
}

export default function App() {
  const page = useHash();
  // Utilisateur connecté (session côté serveur), undefined = pas encore vérifié
  const [utilisateur, setUtilisateur] = useState(undefined);

  const [alerte, setAlerte] = useState(null);

  useEffect(() => {
    api("/api/auth/me").then(setUtilisateur).catch(() => setUtilisateur(null));
  }, []);

  // Le serveur ne reconnaît plus la session : on déconnecte et on renvoie vers la connexion
  useEffect(() => {
    const perdue = () => {
      setUtilisateur(null);
      setAlerte("Votre session a expiré : reconnectez-vous pour continuer.");
      location.hash = "#/connexion";
    };
    window.addEventListener("session-perdue", perdue);
    return () => window.removeEventListener("session-perdue", perdue);
  }, []);

  function connecte(user) {
    setAlerte(null);
    setUtilisateur(user);
  }

  if (utilisateur === undefined) return null;

  let contenu;
  if (page === "#/connexion") contenu = <Connexion setUtilisateur={connecte} alerte={alerte} />;
  else if (page === "#/backoffice") contenu = <Backoffice utilisateur={utilisateur} />;
  else contenu = <Accueil key={utilisateur?.id ?? "anonyme"} utilisateur={utilisateur} />;

  return (
    <>
      <Menu utilisateur={utilisateur} setUtilisateur={setUtilisateur} />
      {contenu}
    </>
  );
}
