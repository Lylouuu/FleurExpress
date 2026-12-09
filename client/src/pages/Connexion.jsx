import { useState } from "react";
import { useDispatch } from "react-redux";
import { postData } from "../api";
import { connecte } from "../store";

// Série 3 - Exercice 3 : formulaire de login (login, password).
// Le submit appelle /api/user ; la réponse positive (JWT, nom complet, likes de
// chaque bouquet) est stockée dans l'état global Redux.
export default function Connexion({ alerte }) {
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const dispatch = useDispatch();

  async function envoyer(e) {
    e.preventDefault();
    const { login, password } = Object.fromEntries(new FormData(e.target));
    setEnvoi(true);
    try {
      const reponse = await postData("/api/user", { login, motDePasse: password });
      dispatch(connecte(reponse));
      location.hash = reponse.user.role === "employe" ? "#/backoffice" : "#/";
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <main className="container page d-flex justify-content-center">
      <div className="card carte-connexion w-100">
        <div className="bandeau">
          <div className="emoji mb-2">💐</div>
          <h1 className="h4 mb-1">Bienvenue</h1>
          <p className="mb-0 small opacity-75">Connectez-vous pour voir les prix, liker et commander.</p>
        </div>
        <form onSubmit={envoyer} className="card-body p-4">
          {alerte && <div className="alert alert-warning">{alerte}</div>}
          <div className="form-floating mb-3">
            <input className="form-control" id="login" name="login" placeholder="Login" required autoComplete="username" />
            <label htmlFor="login">Login</label>
          </div>
          <div className="form-floating mb-3">
            <input className="form-control" id="password" name="password" type="password" placeholder="Mot de passe" required autoComplete="current-password" />
            <label htmlFor="password">Mot de passe</label>
          </div>
          {erreur && <div className="alert alert-danger py-2">{erreur}</div>}
          <button className="btn btn-petal w-100" disabled={envoi}>{envoi ? "Connexion…" : "Se connecter"}</button>
          <a href="#/" className="d-block text-center small mt-3">← Retour aux bouquets</a>
        </form>
      </div>
    </main>
  );
}
