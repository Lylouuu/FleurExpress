export default function PiedDePage() {
  return (
    <footer className="site alert alert-primary rounded-0 border-0 mb-0 py-4">
      <div className="container">
        <div className="row gy-2 align-items-center">
          <div className="col-md-8">
            <p className="mb-0">Fleurs de saison : vos bouquets préférés, livrés à la bonne adresse.</p>
          </div>
          <div className="col-md-4 text-md-end small">
            &copy; {new Date().getFullYear()} Fleurs de saison
          </div>
        </div>
      </div>
    </footer>
  );
}
