import { useEffect, useState } from "react";
import { fetchData, postData, prixDA } from "../api";

// Exercice 4 - Q3 : fenêtre modale d'ajout / modification d'un bouquet (réservée aux employés).
export default function FormulaireBouquet({ bouquet, onFermer, onEnregistre }) {
  const estEdition = Boolean(bouquet);
  const [fleursDispo, setFleursDispo] = useState([]);
  const [nom, setNom] = useState(bouquet?.nom ?? "");
  const [categorie, setCategorie] = useState(bouquet?.categorie ?? "");
  const [description, setDescription] = useState(bouquet?.description ?? "");
  const [image, setImage] = useState(bouquet?.image ?? "");
  const [prix, setPrix] = useState(bouquet?.prix ?? "");
  const [compo, setCompo] = useState(() =>
    (bouquet?.fleurs ?? []).map((f) => ({
      fleurId: f.id,
      quantite: f.BouquetFleur?.quantite ?? 1,
    }))
  );
  const [fleurChoisie, setFleurChoisie] = useState("");
  const [quantiteChoisie, setQuantiteChoisie] = useState(1);
  const [erreur, setErreur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    fetchData("/api/fleurs")
      .then((liste) => {
        setFleursDispo(liste);
        if (liste.length > 0) setFleurChoisie(String(liste[0].id));
      })
      .catch((e) => setErreur(e.message));
  }, []);

  useEffect(() => {
    const echap = (e) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [onFermer]);

  function ajouterFleur() {
    const id = parseInt(fleurChoisie, 10);
    const qte = parseInt(quantiteChoisie, 10);
    if (!(id > 0) || !(qte >= 1)) return;
    setCompo((prev) => {
      const existe = prev.find((l) => l.fleurId === id);
      if (existe) {
        return prev.map((l) => (l.fleurId === id ? { ...l, quantite: l.quantite + qte } : l));
      }
      return [...prev, { fleurId: id, quantite: qte }];
    });
    setQuantiteChoisie(1);
  }

  function retirerFleur(id) {
    setCompo((prev) => prev.filter((l) => l.fleurId !== id));
  }

  async function soumettre(e) {
    e.preventDefault();
    setErreur(null);
    if (!estEdition && compo.length === 0) {
      setErreur("Ajoutez au moins une fleur à la composition.");
      return;
    }
    const payload = {
      nom: nom.trim(),
      categorie: categorie.trim(),
      description: description.trim(),
      image: image.trim(),
      prix: Number(prix),
      ...(compo.length > 0 ? { fleurs: compo } : {}),
    };

    setEnvoi(true);
    try {
      const resultat = estEdition
        ? await postData(`/api/bouquets/${bouquet.id}`, payload, "PUT")
        : await postData("/api/bouquets", payload, "POST");
      onEnregistre(resultat, estEdition);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  const nomFleur = (id) => fleursDispo.find((f) => f.id === id)?.nom ?? `Fleur #${id}`;
  const prixFleur = (id) => fleursDispo.find((f) => f.id === id)?.prixUnitaire;

  return (
    <>
      <div className="modal d-block" tabIndex="-1" role="dialog" aria-modal="true" onClick={onFermer}>
        <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                {estEdition ? `Modifier « ${bouquet.nom} »` : "Ajouter un bouquet"}
              </h5>
              <button type="button" className="btn-close" aria-label="Fermer" onClick={onFermer}></button>
            </div>
            <form onSubmit={soumettre}>
              <div className="modal-body">
                {erreur && <div className="alert alert-danger py-2">{erreur}</div>}
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="fb-nom">Nom</label>
                    <input className="form-control" id="fb-nom" value={nom} onChange={(e) => setNom(e.target.value)} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="fb-categorie">Catégorie</label>
                    <input className="form-control" id="fb-categorie" value={categorie} onChange={(e) => setCategorie(e.target.value)} placeholder="Passion, Printemps…" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="fb-prix">Prix (DA)</label>
                    <input className="form-control" id="fb-prix" type="number" min="0" step="any" value={prix} onChange={(e) => setPrix(e.target.value)} required />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="fb-image">URL de l'image</label>
                    <input className="form-control" id="fb-image" value={image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="fb-description">Description</label>
                    <textarea className="form-control" id="fb-description" rows="2" value={description} onChange={(e) => setDescription(e.target.value)} />
                  </div>
                </div>

                <hr className="my-4" />
                <h6 className="mb-3">Composition</h6>
                <div className="row g-2 align-items-end mb-3">
                  <div className="col-md-7">
                    <label className="form-label small" htmlFor="fb-fleur">Fleur</label>
                    <select className="form-select form-select-sm" id="fb-fleur" value={fleurChoisie} onChange={(e) => setFleurChoisie(e.target.value)}>
                      {fleursDispo.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.nom}{f.prixUnitaire != null ? ` (${prixDA(f.prixUnitaire)})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <label className="form-label small" htmlFor="fb-qte">Quantité</label>
                    <input className="form-control form-control-sm" id="fb-qte" type="number" min="1" value={quantiteChoisie} onChange={(e) => setQuantiteChoisie(e.target.value)} />
                  </div>
                  <div className="col-md-2">
                    <button type="button" className="btn btn-outline-primary btn-sm w-100" onClick={ajouterFleur}>
                      Ajouter
                    </button>
                  </div>
                </div>

                {compo.length === 0 ? (
                  <p className="text-secondary small mb-0">Aucune fleur sélectionnée.</p>
                ) : (
                  <ul className="list-group list-group-sm">
                    {compo.map((l) => (
                      <li key={l.fleurId} className="list-group-item d-flex justify-content-between align-items-center py-2">
                        <span>
                          {l.quantite} × {nomFleur(l.fleurId)}
                          {prixFleur(l.fleurId) != null && (
                            <span className="text-secondary small ms-2">({prixDA(prixFleur(l.fleurId) * l.quantite)})</span>
                          )}
                        </span>
                        <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={() => retirerFleur(l.fleurId)}>
                          Retirer
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline-secondary" onClick={onFermer} disabled={envoi}>Annuler</button>
                <button type="submit" className="btn btn-petal" disabled={envoi}>
                  {envoi ? "Enregistrement…" : estEdition ? "Enregistrer" : "Créer le bouquet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop show"></div>
    </>
  );
}
