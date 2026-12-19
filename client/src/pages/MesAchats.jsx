import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { fetchData, prixDA } from "../api";
import { isAuthentificated } from "../auth";

// Exercice 4 - Q4 : historique des achats de l'utilisateur authentifié.
// Le total de chaque achat est calculé côté back-end.
export default function MesAchats() {
  const authentifie = useSelector(isAuthentificated);
  const [achats, setAchats] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    if (!authentifie) return;
    let annule = false;
    setErreur(null);
    fetchData("/api/achats")
      .then((data) => {
        if (!annule) setAchats(data);
      })
      .catch((e) => {
        if (!annule) setErreur(e.message);
      });
    return () => { annule = true; };
  }, [authentifie]);

  if (!authentifie) {
    return (
      <main className="container page" style={{ maxWidth: 860 }}>
        <div className="alert alert-warning">
          <a href="#/connexion">Connectez-vous</a> pour consulter vos achats.
        </div>
      </main>
    );
  }

  return (
    <main className="container page" style={{ maxWidth: 860 }}>
      <h2 className="page-titre">Mes achats</h2>
      <p className="page-sous-titre">Historique de vos commandes (totaux calculés côté serveur).</p>

      {erreur && <div className="alert alert-danger">{erreur}</div>}
      {!erreur && achats === null && <p className="text-secondary">Chargement de votre historique…</p>}

      {achats?.length === 0 && (
        <div className="bloc p-4">
          <p className="text-secondary mb-0">
            Vous n'avez encore effectué aucun achat. <a href="#/">Découvrir nos bouquets</a>
          </p>
        </div>
      )}

      {achats?.length > 0 && (
        <div className="d-flex flex-column gap-4">
          {achats.map((achat) => {
            const date = new Date(achat.date).toLocaleString("fr-FR", {
              dateStyle: "long",
              timeStyle: "short",
            });
            const total = achat.total ?? achat.montantTotal;
            return (
              <div key={achat.id} className="bloc p-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                  <div>
                    <h3 className="h5 mb-0">Achat n°{achat.id}</h3>
                    <small className="text-secondary">{date}</small>
                  </div>
                  <span className="badge text-bg-primary fs-6">
                    Total : {prixDA(total)}
                  </span>
                </div>
                <table className="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Bouquet</th>
                      <th className="text-center">Quantité</th>
                      <th className="text-end">Prix unitaire</th>
                      <th className="text-end">Sous-total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {achat.bouquets.map((b) => {
                      const quantite = b.quantite ?? b.LigneAchat?.quantite ?? 1;
                      const prixUnitaire = b.prixUnitaire ?? b.LigneAchat?.prixUnitaire ?? 0;
                      const sousTotal = b.sousTotal ?? quantite * prixUnitaire;
                      return (
                        <tr key={b.id}>
                          <td>
                            {b.image && (
                              <img
                                src={b.image}
                                alt=""
                                width="40"
                                height="40"
                                className="rounded me-2"
                                style={{ objectFit: "cover" }}
                              />
                            )}
                            {b.nom}
                          </td>
                          <td className="text-center">{quantite}</td>
                          <td className="text-end text-nowrap">{prixDA(prixUnitaire)}</td>
                          <td className="text-end text-nowrap fw-semibold">{prixDA(sousTotal)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
