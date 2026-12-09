import { useEffect, useState } from "react";
import { enregistrerBouquets } from "../stockage";

// Q2 : composant appelé par App lors de sa création.
// Il se connecte au back-end avec fetch (GET /api/bouquets), enregistre le
// tableau reçu dans localStorage puis le transmet à App.
export default function ChargementBouquets({ onCharge }) {
  const [etat, setEtat] = useState("chargement");

  useEffect(() => {
    let annule = false;

    fetch("/api/bouquets")
      .then((rep) => {
        if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
        return rep.json();
      })
      .then((data) => {
        if (annule) return;
        const mesBouquets = data.map((b) => ({ ...b, liked: b.likeParMoi ?? false }));
        enregistrerBouquets(mesBouquets);
        onCharge(mesBouquets);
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
