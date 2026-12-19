import { useSelector } from "react-redux";
import { prixDA } from "../api";
import { isAuthentificated, userRole } from "../auth";

// Carte d'un bouquet : composition, like (grisé si non authentifié), nombre de
// likes cliquable (liste des likeurs), ajout au panier.
// Exercice 4 - Q3 : les boutons « Modifier » et « Supprimer » ne sont affichés que
// si l'utilisateur a le rôle « employe ».
const COULEURS = ["head-rose", "head-tulip", "head-field", "head-sun"];

export default function Bouquet({ bouquet, couleur = 0, onLike, onVoirLikeurs, onAjouter, onModifier, onSupprimer }) {
  const authentifie = useSelector(isAuthentificated);
  const estEmploye = useSelector(userRole) === "employe";
  const nbLikes = useSelector((s) => s.auth.likes[bouquet.id]) ?? bouquet.nbLikes;
  const liked = useSelector((s) => s.auth.mesLikes.includes(bouquet.id));

  return (
    <div className="col">
      <div className="card bouquet-card h-100">
        <div className={`card-header ${COULEURS[couleur % COULEURS.length]}`}>{bouquet.categorie || "Bouquet"}</div>
        <img src={bouquet.image} className="card-img-top" alt={bouquet.nom} />
        <div className="card-body">
          <h3 className="h5 card-title">{bouquet.nom}</h3>
          <p className="card-text">{bouquet.description}</p>
          {bouquet.fleurs?.length > 0 && (
            <ul className="compo">
              {bouquet.fleurs.map((f) => (
                <li key={f.id}>{f.BouquetFleur?.quantite} × {f.nom}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
          {bouquet.prix != null
            ? <strong className="prix text-nowrap">{prixDA(bouquet.prix)}</strong>
            : <a href="#/connexion" className="small text-secondary">Prix réservé aux membres</a>}
          <div className="d-flex gap-2 align-items-center">
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className={`btn ${liked ? "btn-danger" : "btn-outline-danger"}`}
                onClick={() => onLike(bouquet.id)}
                disabled={!authentifie}
                title={authentifie ? (liked ? "Retirer le like" : "Liker") : "Connectez-vous pour liker"}
              >
                {liked ? "❤️" : "🤍"}
              </button>
              {authentifie && nbLikes != null && (
                <button type="button" className="btn btn-outline-danger" onClick={() => onVoirLikeurs(bouquet)}
                  title="Voir qui a liké ce bouquet">
                  {nbLikes}
                </button>
              )}
            </div>
            <button type="button" className="btn btn-petal btn-sm" onClick={() => onAjouter(bouquet)} disabled={!authentifie}>
              🛒 Panier
            </button>
          </div>
          {estEmploye && (
            <div className="w-100 d-flex gap-2 pt-2 border-top">
              <button type="button" className="btn btn-outline-primary btn-sm flex-grow-1" onClick={() => onModifier?.(bouquet)}>
                Modifier
              </button>
              <button type="button" className="btn btn-outline-danger btn-sm flex-grow-1" onClick={() => onSupprimer?.(bouquet)}>
                Supprimer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
