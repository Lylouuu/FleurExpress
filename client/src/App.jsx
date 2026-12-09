import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Menu from "./components/Menu.jsx";
import Accueil from "./pages/Accueil.jsx";
import Connexion from "./pages/Connexion.jsx";
import Backoffice from "./pages/Backoffice.jsx";
import Panier from "./pages/Panier.jsx";
import PiedDePage from "./components/PiedDePage.jsx";

// Navigation simple par le hash de l'URL : #/  #/connexion  #/panier  #/backoffice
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
  const userId = useSelector((s) => s.auth.user?.id);
  const [alerte, setAlerte] = useState(null);

  // Haut de page à chaque changement de page
  useEffect(() => {
    if (page.startsWith("#/")) window.scrollTo(0, 0);
  }, [page]);

  // JWT expiré ou révoqué (voir api.js) : on renvoie vers la connexion
  useEffect(() => {
    const perdue = () => {
      setAlerte("Votre session a expiré : reconnectez-vous pour continuer.");
      location.hash = "#/connexion";
    };
    window.addEventListener("session-perdue", perdue);
    return () => window.removeEventListener("session-perdue", perdue);
  }, []);

  useEffect(() => {
    if (userId) setAlerte(null);
  }, [userId]);

  let contenu;
  if (page === "#/connexion") contenu = <Connexion alerte={alerte} />;
  else if (page === "#/backoffice") contenu = <Backoffice />;
  else if (page === "#/panier") contenu = <Panier />;
  // key : la liste est rechargée (avec ou sans prix) quand l'utilisateur change
  else contenu = <Accueil key={userId ?? "anonyme"} />;

  return (
    <>
      <Menu />
      {contenu}
      <PiedDePage />
    </>
  );
}
