import { useEffect, useRef } from "react";
import { Carousel } from "bootstrap";

// Carrousel d'accueil (Bootstrap)
const DIAPOS = [
  { titre: "Roses de saison", texte: "Douze tiges à longue floraison.", image: "https://images.unsplash.com/photo-1621832990437-02599ece5c80?w=1400&auto=format&fit=crop&q=70" },
  { titre: "Tulipes en cornet", texte: "Quinze tulipes mêlées.", image: "https://images.unsplash.com/photo-1778834604139-a1d41d5cd2cb?q=70&w=1400&auto=format&fit=crop" },
  { titre: "Tournesols", texte: "Huit grandes fleurs.", image: "https://images.unsplash.com/photo-1599270613570-a620f2e59f75?q=70&w=1400&auto=format&fit=crop" },
  { titre: "Champêtre", texte: "Marguerites et lavande.", image: "https://images.unsplash.com/photo-1622453627820-9bb1a7cbc702?q=70&w=1400&auto=format&fit=crop" },
];

export default function Hero() {
  const ref = useRef(null);

  // Le carrousel est affiché par React après le chargement de la page :
  // on démarre le défilement automatique nous-mêmes.
  useEffect(() => {
    const carrousel = Carousel.getOrCreateInstance(ref.current, { interval: 5000, ride: "carousel" });
    carrousel.cycle();
    return () => carrousel.dispose();
  }, []);

  return (
    <div id="hero" ref={ref} className="carousel slide carousel-fade hero">
      <div className="carousel-indicators">
        {DIAPOS.map((d, i) => (
          <button key={d.titre} type="button" data-bs-target="#hero" data-bs-slide-to={i}
            className={i === 0 ? "active" : undefined} aria-label={d.titre} aria-current={i === 0 ? "true" : undefined} />
        ))}
      </div>
      <div className="carousel-inner">
        {DIAPOS.map((d, i) => (
          <div key={d.titre} className={`carousel-item${i === 0 ? " active" : ""}`} data-bs-interval="5000">
            <img src={d.image} className="d-block w-100" alt={d.titre} />
            <div className="carousel-caption">
              <h2>{d.titre}</h2>
              <p>{d.texte}</p>
              <a href="#bouquets" className="btn btn-petal">Voir les bouquets</a>
            </div>
          </div>
        ))}
      </div>
      <button className="carousel-control-prev" type="button" data-bs-target="#hero" data-bs-slide="prev" aria-label="Précédent">
        <span className="carousel-control-prev-icon"></span>
      </button>
      <button className="carousel-control-next" type="button" data-bs-target="#hero" data-bs-slide="next" aria-label="Suivant">
        <span className="carousel-control-next-icon"></span>
      </button>
    </div>
  );
}
