import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { postData, prixDA } from "../api";
import { isAuthentificated } from "../auth";
import { changerQuantite, retirer, vider } from "../store";

// Série 3 - Exercices 3 & 4 : panier. L'achat envoie la liste des bouquets
// avec le cookie httpOnly JWT (credentials: "include" ajouté par postData).
export default function Panier() {
  const lignes = useSelector((s) => s.panier.lignes);
  const authentifie = useSelector(isAuthentificated);
  const dispatch = useDispatch();
  const [message, setMessage] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const total = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);

  async function acheter() {
    setEnvoi(true);
    try {
      const achat = await postData("/api/achats", {
        lignes: lignes.map((l) => ({ bouquetId: l.bouquetId, quantite: l.quantite })),
      });
      dispatch(vider());
      const date = new Date(achat.date).toLocaleString("fr-FR");
      setMessage({
        type: "success",
        texte: `Achat n°${achat.id} du ${date} enregistré : ${prixDA(achat.montantTotal)}.`,
        lienAchats: true,
      });
    } catch (e) {
      setMessage({ type: "danger", texte: e.message });
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <main className="container page" style={{ maxWidth: 860 }}>
      <h2 className="page-titre">Mon panier</h2>
      <p className="page-sous-titre">Vérifiez vos bouquets avant de valider l'achat.</p>
      {message && (
        <div className={`alert alert-${message.type} d-flex justify-content-between align-items-center`}>
          <span>{message.texte}</span>
          {message.lienAchats && <a href="#/mes-achats" className="alert-link">Voir mes achats</a>}
        </div>
      )}

      {!authentifie && (
        <div className="alert alert-warning">
          <a href="#/connexion">Connectez-vous</a> pour acheter.
        </div>
      )}

      {lignes.length === 0 ? (
        <p className="text-secondary">Votre panier est vide. <a href="#/">Voir les bouquets</a></p>
      ) : (
        <div className="bloc p-4">
          <table className="table align-middle">
            <thead>
              <tr><th>Bouquet</th><th>Prix</th><th style={{ width: 130 }}>Quantité</th><th className="text-end">Sous-total</th><th></th></tr>
            </thead>
            <tbody>
              {lignes.map((l) => (
                <tr key={l.bouquetId}>
                  <td>
                    <img src={l.image} alt="" width="48" height="48" className="rounded me-2" style={{ objectFit: "cover" }} />
                    {l.nom}
                  </td>
                  <td className="text-nowrap">{prixDA(l.prix)}</td>
                  <td>
                    <input type="number" min="1" className="form-control form-control-sm" value={l.quantite}
                      aria-label={`Quantité de ${l.nom}`}
                      onChange={(e) => dispatch(changerQuantite({ bouquetId: l.bouquetId, quantite: parseInt(e.target.value, 10) || 1 }))} />
                  </td>
                  <td className="text-end text-nowrap">{prixDA(l.prix * l.quantite)}</td>
                  <td className="text-end">
                    <button className="btn btn-sm btn-link text-danger" onClick={() => dispatch(retirer(l.bouquetId))}>Retirer</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="d-flex justify-content-between align-items-center">
            <button className="btn btn-outline-secondary btn-sm" onClick={() => dispatch(vider())}>Vider le panier</button>
            <div className="d-flex align-items-center gap-3">
              <span>Total : <strong>{prixDA(total)}</strong></span>
              <button className="btn btn-petal" onClick={acheter} disabled={!authentifie || envoi}>
                {envoi ? "Envoi…" : "Acheter"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
