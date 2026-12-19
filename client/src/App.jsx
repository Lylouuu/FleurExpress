import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Menu from "./components/Menu.jsx";
import Accueil from "./pages/Accueil.jsx";
import Connexion from "./pages/Connexion.jsx";
import Backoffice from "./pages/Backoffice.jsx";
import Panier from "./pages/Panier.jsx";
import MesAchats from "./pages/MesAchats.jsx";
import PiedDePage from "./components/PiedDePage.jsx";
import { fetchData } from "./api.js";
import { connecte, deconnecte } from "./store.js";

// Navigation simple par le hash de l'URL : #/  #/connexion  #/panier  #/mes-achats  #/backoffice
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
  const dispatch = useDispatch();
  const [alerte, setAlerte] = useState(null);
  const [sessionVerifiee, setSessionVerifiee] = useState(false);

  // Exercice 4 - Q5 : au chargement (ex. après F5), on interroge /api/user/me
  // qui lit le cookie httpOnly pour remplir l'état global Redux.
  useEffect(() => {
    let annule = false;
    fetchData("/api/user/me")
      .then((data) => {
        if (!annule) dispatch(connecte(data));
      })
      .catch(() => {
        if (!annule) dispatch(deconnecte());
      })
      .finally(() => {
        if (!annule) setSessionVerifiee(true);
      });
    return () => { annule = true; };
  }, [dispatch]);

  // Haut de page à chaque changement de page
  useEffect(() => {
    if (page.startsWith("#/")) window.scrollTo(0, 0);
  }, [page]);

  // Cookie/JWT expiré ou révoqué (voir api.js) : on renvoie vers la connexion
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
  if (!sessionVerifiee && (page === "#/backoffice" || page === "#/mes-achats")) {
    contenu = <main className="container page"><p className="text-secondary">Vérification de la session…</p></main>;
  } else if (page === "#/connexion") {
    contenu = <Connexion alerte={alerte} />;
  } else if (page === "#/backoffice") {
    contenu = <Backoffice />;
  } else if (page === "#/panier") {
    contenu = <Panier />;
  } else if (page === "#/mes-achats") {
    contenu = <MesAchats />;
  } else {
    // key : la liste est rechargée (avec ou sans prix) quand l'utilisateur change
    contenu = <Accueil key={userId ?? "anonyme"} />;
  }

  return (
    <>
      <Menu />
      {contenu}
      <PiedDePage />
    </>
  );
}
