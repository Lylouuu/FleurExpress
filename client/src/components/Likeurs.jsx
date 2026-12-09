import { useEffect, useState } from "react";
import { fetchData } from "../api";

// Fenêtre listant les utilisateurs qui ont liké un bouquet
export default function Likeurs({ bouquet, onFermer }) {
  const [likeurs, setLikeurs] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    fetchData(`/api/bouquets/${bouquet.id}/likeurs`).then(setLikeurs).catch((e) => setErreur(e.message));
  }, [bouquet.id]);

  useEffect(() => {
    const echap = (e) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [onFermer]);

  return (
    <>
      <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" onClick={onFermer}>
        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Ils aiment « {bouquet.nom} »</h5>
              <button type="button" className="btn-close" aria-label="Fermer" onClick={onFermer}></button>
            </div>
            <div className="modal-body">
              {erreur && <div className="alert alert-danger mb-0">{erreur}</div>}
              {!erreur && !likeurs && <p className="text-secondary mb-0">Chargement…</p>}
              {likeurs?.length === 0 && <p className="text-secondary mb-0">Personne n'a encore liké ce bouquet.</p>}
              {likeurs?.length > 0 && (
                <ul className="list-group list-group-flush">
                  {likeurs.map((u) => <li key={u.id} className="list-group-item">❤️ {u.nomComplet}</li>)}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show"></div>
    </>
  );
}
