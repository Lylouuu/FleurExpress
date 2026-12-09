import { api } from "../api";
import { isAuthentificated, whoIsAuthentificated } from "../auth";

// Menu : l'élément « Mon Compte » porte le nom complet de l'utilisateur s'il
// est authentifié, « Mon Compte » sinon.
export default function Menu({ utilisateur, setUtilisateur }) {
  const intitule = isAuthentificated() ? whoIsAuthentificated() : "Mon Compte";

  async function deconnexion() {
    await api("/api/auth/logout", { method: "POST" });
    setUtilisateur(null);
    location.hash = "#/";
  }

  return (
    <nav className="navbar navbar-dark bg-primary fixed-top">
      <div className="container">
        <a className="navbar-brand d-flex align-items-center gap-2" href="#/">
          <span className="spinner-grow spinner-grow-sm text-warning"></span>
          Fleurs de saison
        </a>
        <div className="dropdown">
          <button className="btn btn-sm btn-light dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            {intitule}
          </button>
          <ul className="dropdown-menu dropdown-menu-end">
            {utilisateur ? (
              <>
                {utilisateur.role === "employe" && (
                  <li><a className="dropdown-item" href="#/backoffice">Back-office</a></li>
                )}
                <li><button className="dropdown-item" onClick={deconnexion}>Déconnexion</button></li>
              </>
            ) : (
              <li><a className="dropdown-item" href="#/connexion">Se connecter</a></li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
