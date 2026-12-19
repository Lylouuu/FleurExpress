import { useDispatch, useSelector } from "react-redux";
import { postData } from "../api";
import { isAuthentificated, userRole, whoIsAuthentificated } from "../auth";
import { deconnecte } from "../store";
import { enregistrerBouquets } from "../stockage";

// Menu : « Mon Compte » porte le nom complet de l'utilisateur authentifié,
// avec un sous-menu contenant « Mes achats » et « Logout ».
export default function Menu() {
  const authentifie = useSelector(isAuthentificated);
  const nom = useSelector(whoIsAuthentificated);
  const role = useSelector(userRole);
  const nbArticles = useSelector((s) => s.panier.lignes.reduce((n, l) => n + l.quantite, 0));
  const dispatch = useDispatch();

  // Logout : action logout du contrôleur user (révocation JWT + suppression cookie httpOnly)
  async function logout() {
    try {
      await postData("/api/user/logout");
    } catch {
      /* jeton déjà invalide : on se déconnecte quand même */
    }
    dispatch(deconnecte());
    enregistrerBouquets(null); // le cache contenait les prix
    location.hash = "#/";
  }

  return (
    <nav className="navbar navbar-dark bg-primary fixed-top">
      <div className="container">
        <a className="navbar-brand d-flex align-items-center gap-2" href="#/">
          <span className="spinner-grow spinner-grow-sm text-warning"></span>
          Fleurs de saison
        </a>
        <div className="d-flex align-items-center gap-2">
          {authentifie && (
            <a className="btn btn-sm btn-warning" href="#/panier">
              🛒 Panier {nbArticles > 0 && <span className="badge text-bg-light">{nbArticles}</span>}
            </a>
          )}
          <div className="dropdown">
            <button className="btn btn-sm btn-light dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
              {authentifie ? nom : "Mon Compte"}
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              {authentifie ? (
                <>
                  {role === "employe" && <li><a className="dropdown-item" href="#/backoffice">Back-office</a></li>}
                  <li><a className="dropdown-item" href="#/panier">Mon panier</a></li>
                  <li><a className="dropdown-item" href="#/mes-achats">Mes achats</a></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><button className="dropdown-item" onClick={logout}>Logout</button></li>
                </>
              ) : (
                <li><a className="dropdown-item" href="#/connexion">Se connecter</a></li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
}
