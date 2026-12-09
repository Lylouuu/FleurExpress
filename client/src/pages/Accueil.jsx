import { useCallback, useState } from "react";
import Bouquet from "../components/Bouquet.jsx";
import Likeurs from "../components/Likeurs.jsx";
import { isAuthentificated } from "../auth.js";
import ChargementBouquets from "../components/ChargementBouquets.jsx";
import { lireBouquets, enregistrerBouquets } from "../stockage.js";
import { api, json, prixDA } from "../api.js";

export default function Accueil({ utilisateur }) {
  // Toutes les données viennent du back-end (mises en cache dans localStorage)
  const [bouquets, setBouquets] = useState(() => lireBouquets() ?? []);
  const [likeursDe, setLikeursDe] = useState(null);
  const fermerLikeurs = useCallback(() => setLikeursDe(null), []);
  const [message, setMessage] = useState(null);

  const onCharge = useCallback((recus) => setBouquets(recus), []);

  function majBouquet(id, champs) {
    setBouquets((actuels) => {
      const maj = actuels.map((b) => (b.id === id ? { ...b, ...champs } : b));
      enregistrerBouquets(maj);
      return maj;
    });
  }

  // Série 3 Q4/Q8 : le like est enregistré en base (table Like + nbLikes du bouquet).
  // Il faut être connecté : le like appartient à un utilisateur.
  async function basculerLike(id) {
    if (!isAuthentificated()) return;
    if (!utilisateur) {
      location.hash = "#/connexion";
      return;
    }
    try {
      const { likeParMoi, nbLikes } = await api(`/api/bouquets/${id}/like`, { method: "POST" });
      majBouquet(id, { liked: likeParMoi, nbLikes });
    } catch (e) {
      setMessage({ type: "danger", texte: e.message });
    }
  }

  // Série 3 Q5 : achat d'un bouquet lors d'une transaction datée
  async function commander(bouquet) {
    if (!utilisateur) {
      location.hash = "#/connexion";
      return;
    }
    try {
      const achat = await api("/api/achats", json("POST", { lignes: [{ bouquetId: bouquet.id, quantite: 1 }] }));
      const date = new Date(achat.date).toLocaleString("fr-FR");
      setMessage({ type: "success", texte: `Commande du ${date} : « ${bouquet.nom} » pour ${prixDA(achat.montantTotal)}.` });
    } catch (e) {
      setMessage({ type: "danger", texte: e.message });
    }
  }

  return (
    <main className="container py-5" style={{ marginTop: 56 }}>
      <h2 className="mb-1">Nos compositions de la semaine</h2>
      <p className="text-secondary mb-4">
        Choisissez un bouquet, indiquez l'adresse, nous nous occupons du reste.
      </p>

      <ChargementBouquets onCharge={onCharge} />
      {message && <div className={`alert alert-${message.type}`}>{message.texte}</div>}

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-4">
        {bouquets.map((b) => (
          <Bouquet key={b.id} bouquet={b} onLike={basculerLike} onVoirLikeurs={setLikeursDe} onCommander={commander} />
        ))}
      </div>

      {likeursDe && <Likeurs bouquet={likeursDe} onFermer={fermerLikeurs} />}
    </main>
  );
}
