import { useState } from "react";
import { api, json } from "../api";

export default function Connexion({ setUtilisateur, alerte }) {
  const [erreur, setErreur] = useState(null);

  async function envoyer(e) {
    e.preventDefault();
    try {
      const user = await api("/api/auth/login", json("POST", Object.fromEntries(new FormData(e.target))));
      setUtilisateur(user);
      location.hash = user.role === "employe" ? "#/backoffice" : "#/";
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
        <label className="form-label" htmlFor="motDePasse">Mot de passe</label>
        <input className="form-control mb-3" id="motDePasse" name="motDePasse" type="password" required autoComplete="current-password" />
        {erreur && <div className="alert alert-danger">{erreur}</div>}
        <button className="btn btn-primary w-100">Se connecter</button>
        <p className="small text-muted mt-3 mb-0">
          Comptes de test : <code>admin / admin123</code> (employé), <code>lynda / lynda123</code> (cliente)
        </p>
      </form>
    </main>
  );
}
