import { useEffect, useState } from "react";
import { fetchData } from "../api";
import { enregistrerBouquets } from "../stockage";

// Composant appelé par la page d'accueil à sa création : il récupère les bouquets
// du back-end (avec le JWT s'il existe), les enregistre dans localStorage et les
// transmet à la page.
export default function ChargementBouquets({ onCharge }) {
  const [etat, setEtat] = useState("chargement");

  useEffect(() => {
    let annule = false;
    fetchData("/api/bouquets")
      .then((data) => {
        if (annule) return;
        enregistrerBouquets(data);
        onCharge(data);
        setEtat("ok");
      })
      .catch((err) => {
        if (annule) return;
        console.error("Back-end injoignable :", err);
        setEtat("erreur");
      });
    return () => { annule = true; };
  }, [onCharge]);

  if (etat === "chargement") {
    return <p className="text-secondary">Chargement des bouquets depuis le serveur…</p>;
  }
  if (etat === "erreur") {
    return (
      <div className="alert alert-warning">
        Serveur injoignable : affichage des bouquets enregistrés dans le navigateur.
      </div>
    );
  }
  return null;
}
