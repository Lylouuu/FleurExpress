import { useState } from "react";
import { useDispatch } from "react-redux";
import { postData } from "../api";
import { connecte } from "../store";

// Série 3 - Exercice 3 : formulaire de login (login, password).
// Le submit appelle /api/user ; la réponse positive (JWT, nom complet, likes de
// chaque bouquet) est stockée dans l'état global Redux.
export default function Connexion({ alerte }) {
  const [erreur, setErreur] = useState(null);
  const dispatch = useDispatch();

  async function envoyer(e) {
    e.preventDefault();
    const { login, password } = Object.fromEntries(new FormData(e.target));
    try {
      const reponse = await postData("/api/user", { login, motDePasse: password });
      dispatch(connecte(reponse));
      location.hash = reponse.user.role === "employe" ? "#/backoffice" : "#/";
    } catch (err) {
      setErreur(err.message);
    }
  }

  return (
    <main className="container py-5" style={{ marginTop: 56, maxWidth: 420 }}>
      <form onSubmit={envoyer} className="card card-body shadow-sm">
        <h1 className="h4 mb-3 text-center">Connexion</h1>
        {alerte && <div className="alert alert-warning">{alerte}</div>}
        <label className="form-label" htmlFor="login">Login</label>
        <input className="form-control mb-3" id="login" name="login" required autoComplete="username" />
        <label className="form-label" htmlFor="password">Mot de passe</label>
        <input className="form-control mb-3" id="password" name="password" type="password" required autoComplete="current-password" />
        {erreur && <div className="alert alert-danger">{erreur}</div>}
        <button className="btn btn-primary w-100">Se connecter</button>
        <p className="small text-muted mt-3 mb-0">
          Comptes de test : <code>admin / admin123</code> (employé), <code>lynda / lynda123</code> (cliente)
        </p>
      </form>
    </main>
  );
}
