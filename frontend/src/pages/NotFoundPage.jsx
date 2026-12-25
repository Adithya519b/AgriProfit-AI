import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div className="container section-pad">
      <div className="info-panel text-center py-5">
        <h1 className="h3 mb-2">Page not found</h1>
        <p className="text-muted">The page you requested does not exist.</p>
        <Link to="/" className="btn btn-agri">Go to Home</Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
