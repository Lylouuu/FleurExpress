import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { fetchData, postData, postFormulaire, prixDA } from "../api";

// Série 3 Q9 : formulaire back-office de confection d'un bouquet.
// Le bouquet en cours (brouillon) est stocké côté serveur dans la SESSION
// (req.session.brouillon) jusqu'à sa finalisation ; Q10 : il est aussi
// sauvegardé en base pour être retrouvé après une déconnexion.
const URL = "/api/backoffice/brouillon";

export default function Backoffice() {
  const utilisateur = useSelector((s) => s.auth.user);
  const [fleurs, setFleurs] = useState([]);
  const [brouillon, setBrouillon] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (utilisateur?.role !== "employe") return;
    Promise.all([fetchData("/api/fleurs"), fetchData(URL)])
      .then(([f, b]) => { setFleurs(f); setBrouillon(b); })
      .catch((e) => setMessage({ type: "danger", texte: e.message }));
  }, [utilisateur]);

  if (utilisateur?.role !== "employe") {
    return (
      <main className="container py-5" style={{ marginTop: 56 }}>
        <div className="alert alert-warning">
          Réservé aux employés. <a href="#/connexion">Se connecter</a>
        </div>
      </main>
    );
  }

  async function action(requete, succes) {
    try {
      const r = await requete();
      if (r?.fleurs) setBrouillon(r);
      setMessage(succes ? { type: "success", texte: succes } : null);
      return r;
    } catch (e) {
      setMessage({ type: "danger", texte: e.message });
    }
  }

  const donnees = (e) => Object.fromEntries(new FormData(e.target));

  function enregistrerInfos(e) {
    e.preventDefault();
    action(() => postData(`${URL}/infos`, donnees(e), "PUT"), "Informations enregistrées.");
  }

  function ajouterFleur(e) {
    e.preventDefault();
    action(() => postData(`${URL}/fleurs`, donnees(e)));
  }

  function envoyerImage(e) {
    e.preventDefault();
    action(() => postFormulaire(`${URL}/image`, new FormData(e.target)), "Image téléversée.");
    e.target.reset();
  }

  async function finaliser() {
    const bouquet = await action(() => postData(`${URL}/finaliser`));
    if (bouquet) {
      setBrouillon(await fetchData(URL));
      setMessage({ type: "success", texte: `Bouquet « ${bouquet.nom} » créé !` });
    }
  }

  function abandonner() {
    if (confirm("Abandonner le bouquet en cours ?")) {
      action(() => fetchData(URL, "DELETE"), "Brouillon supprimé.");
    }
  }

  if (!brouillon) {
    return <main className="container py-5" style={{ marginTop: 56 }}>Chargement…</main>;
  }

  return (
    <main className="container py-5" style={{ marginTop: 56 }}>
      <h2 className="mb-3">Back-office : nouveau bouquet</h2>
      <div className="alert alert-info">
        Le bouquet en cours est gardé en session et sauvegardé automatiquement :
        vous pouvez vous déconnecter et reprendre plus tard.
      </div>
      {message && <div className={`alert alert-${message.type}`}>{message.texte}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          {/* key : le formulaire est recréé quand le brouillon change (valeurs à jour) */}
          <form key={`infos-${brouillon.nom}-${brouillon.prix}`} onSubmit={enregistrerInfos} className="card card-body mb-4">
            <h3 className="h5">1. Informations</h3>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="nom">Nom</label>
                <input className="form-control" id="nom" name="nom" defaultValue={brouillon.nom} required />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="categorie">Catégorie</label>
                <input className="form-control" id="categorie" name="categorie" defaultValue={brouillon.categorie} placeholder="Passion, Printemps…" />
              </div>
              <div className="col-12">
                <label className="form-label" htmlFor="description">Description</label>
                <textarea className="form-control" id="description" name="description" rows="2" defaultValue={brouillon.description} />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="prix">Prix de vente (DA)</label>
                <input className="form-control" id="prix" name="prix" type="number" min="0" defaultValue={brouillon.prix ?? ""} placeholder="Vide = coût des fleurs" />
              </div>
            </div>
            <button className="btn btn-outline-primary mt-3 align-self-start">Enregistrer</button>
          </form>

          <form onSubmit={ajouterFleur} className="card card-body mb-4">
            <h3 className="h5">2. Composition (type et nombre de fleurs)</h3>
            <div className="row g-2 align-items-end">
              <div className="col-md-6">
                <label className="form-label" htmlFor="fleurId">Fleur</label>
                <select className="form-select" id="fleurId" name="fleurId" required>
                  {fleurs.map((f) => (
                    <option key={f.id} value={f.id}>{f.nom} ({prixDA(f.prixUnitaire)})</option>
                  ))}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label" htmlFor="quantite">Nombre</label>
                <input className="form-control" id="quantite" name="quantite" type="number" min="1" defaultValue="1" required />
              </div>
              <div className="col-md-3">
                <button className="btn btn-outline-primary w-100">Ajouter</button>
              </div>
            </div>
          </form>

          <form onSubmit={envoyerImage} className="card card-body">
            <h3 className="h5">3. Image</h3>
            <div className="input-group">
              <input className="form-control" type="file" name="image" accept="image/*" required />
              <button className="btn btn-outline-primary">Téléverser</button>
            </div>
          </form>
        </div>

        <div className="col-lg-5">
          <div className="card card-body">
            <h3 className="h5">Bouquet en cours</h3>
            {brouillon.image && <img src={brouillon.image} alt="" className="w-100 rounded mb-3" style={{ maxHeight: 220, objectFit: "cover" }} />}
            <p className="mb-1">
              <strong>{brouillon.nom || "(sans nom)"}</strong>{" "}
              {brouillon.categorie && <span className="badge bg-secondary">{brouillon.categorie}</span>}
            </p>
            <p className="text-muted small">{brouillon.description}</p>
            <table className="table table-sm">
              <thead><tr><th>Fleur</th><th>Nb</th><th>Sous-total</th><th></th></tr></thead>
              <tbody>
                {brouillon.fleurs.map((l) => (
                  <tr key={l.fleurId}>
                    <td>{l.nom}</td>
                    <td>{l.quantite}</td>
                    <td>{prixDA(l.prixUnitaire * l.quantite)}</td>
                    <td>
                      <button className="btn btn-sm btn-link text-danger p-0"
                        onClick={() => action(() => fetchData(`${URL}/fleurs/${l.fleurId}`, "DELETE"))}>
                        Retirer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mb-1">Coût des fleurs : <strong>{prixDA(brouillon.coutFleurs)}</strong></p>
            <p>Prix de vente : <strong>{prixDA(brouillon.prix ?? brouillon.coutFleurs)}</strong></p>
            <div className="d-flex gap-2">
              <button className="btn btn-primary flex-grow-1" onClick={finaliser}>Finaliser le bouquet</button>
              <button className="btn btn-outline-danger" onClick={abandonner}>Abandonner</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
