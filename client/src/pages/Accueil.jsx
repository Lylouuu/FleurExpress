import { useCallback, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Bouquet from "../components/Bouquet.jsx";
import Hero from "../components/Hero.jsx";
import Likeurs from "../components/Likeurs.jsx";
import ChargementBouquets from "../components/ChargementBouquets.jsx";
import { isAuthentificated } from "../auth.js";
import { lireBouquets } from "../stockage.js";
import { postData } from "../api.js";
import { ajouter, likeMisAJour } from "../store.js";

export default function Accueil() {
  // Toutes les données viennent du back-end (mises en cache dans localStorage)
  const [bouquets, setBouquets] = useState(() => lireBouquets() ?? []);
  const [likeursDe, setLikeursDe] = useState(null);
  const [message, setMessage] = useState(null);
  const authentifie = useSelector(isAuthentificated);
  const dispatch = useDispatch();

  const onCharge = useCallback((recus) => setBouquets(recus), []);
  const fermerLikeurs = useCallback(() => setLikeursDe(null), []);

  // Like / unlike (seulement si authentifié : sinon le bouton est grisé)
  async function basculerLike(id) {
    if (!authentifie) return;
    try {
      const { likeParMoi, nbLikes } = await postData(`/api/bouquets/${id}/like`);
      dispatch(likeMisAJour({ id, nbLikes, likeParMoi }));
    } catch (e) {
      setMessage({ type: "danger", texte: e.message });
    }
  }

  function ajouterAuPanier(bouquet) {
    if (!authentifie) return;
    dispatch(ajouter(bouquet));
    setMessage({ type: "success", texte: `« ${bouquet.nom} » ajouté au panier.` });
  }

  return (
    <>
      <Hero />

      <main className="container page" id="bouquets">
        <h2 className="page-titre">Nos compositions de la semaine</h2>
        <p className="page-sous-titre">
          Choisissez un bouquet, indiquez l'adresse, nous nous occupons du reste.
          {!authentifie && <> <a href="#/connexion">Connectez-vous</a> pour voir les prix, liker et commander.</>}
        </p>

        <ChargementBouquets onCharge={onCharge} />
        {message && (
          <div className={`alert alert-${message.type} d-flex justify-content-between align-items-center`}>
            <span>{message.texte}</span>
            {message.type === "success" && <a href="#/panier" className="alert-link">Voir le panier</a>}
          </div>
        )}

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-4">
          {bouquets.map((b, i) => (
            <Bouquet key={b.id} bouquet={b} couleur={i} onLike={basculerLike} onVoirLikeurs={setLikeursDe} onAjouter={ajouterAuPanier} />
          ))}
        </div>

        {likeursDe && <Likeurs bouquet={likeursDe} onFermer={fermerLikeurs} />}
      </main>

      <section className="container pb-5" id="livraison">
        <div className="panel-jumbo p-4 p-md-5">
          <h2 className="display-title display-6 mb-3">Une adresse, un jour, un bouquet</h2>
          <p className="lead mb-4">Choisissez votre bouquet préféré et profitez de notre service de livraison.</p>
          <a href="#bouquets" className="btn btn-warning btn-lg rounded-pill fw-semibold px-4">Choisir un bouquet</a>
        </div>
      </section>
    </>
  );
}
