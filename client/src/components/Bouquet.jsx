import { prixDA } from "../api";
import { isAuthentificated } from "../auth";

// Carte d'un bouquet : composition, like (grisé si non authentifié),
// nombre de likes cliquable (liste des likeurs), achat.
export default function Bouquet({ bouquet, onLike, onVoirLikeurs, onCommander }) {
  const authentifie = isAuthentificated();

  return (
    <div className="col">
      <div className="card bouquet-card h-100">
        <div className="card-header head-rose">{bouquet.categorie || "Bouquet"}</div>
        <img src={bouquet.image} className="card-img-top" alt={bouquet.nom} />
        <div className="card-body">
          <h3 className="h5 card-title">{bouquet.nom}</h3>
          <p className="card-text">{bouquet.description}</p>
          {bouquet.fleurs?.length > 0 && (
            <ul className="small text-secondary ps-3 mb-0">
              {bouquet.fleurs.map((f) => (
                <li key={f.id}>{f.BouquetFleur?.quantite} × {f.nom}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
          <strong className="text-nowrap">{prixDA(bouquet.prix)}</strong>
          <div className="d-flex gap-2 align-items-center">
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className={`btn ${bouquet.liked ? "btn-danger" : "btn-outline-danger"}`}
                onClick={() => onLike(bouquet.id)}
                disabled={!authentifie}
                title={authentifie ? (bouquet.liked ? "Retirer le like" : "Liker") : "Connectez-vous pour liker"}
              >
                {bouquet.liked ? "❤️" : "🤍"}
              </button>
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={() => onVoirLikeurs(bouquet)}
                title="Voir qui a liké ce bouquet"
              >
                {bouquet.nbLikes ?? 0}
              </button>
            </div>
            <button type="button" className="btn btn-petal btn-sm" onClick={() => onCommander(bouquet)}>
              Commander
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
