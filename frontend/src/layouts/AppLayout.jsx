import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function AppLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <nav className="navbar navbar-expand-lg navbar-agri sticky-top">
        <div className="container">
          <NavLink className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">
            <span className="brand-mark">AP</span>
            <span>AgriProfit AI</span>
          </NavLink>
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"
            aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="mainNav">
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
              <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/">Home</NavLink></li>
              {isAuthenticated && (
                <>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/dashboard">Dashboard</NavLink></li>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/farms">My Farms</NavLink></li>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/soil">Soil</NavLink></li>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/weather">Weather</NavLink></li>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/crops">Crops</NavLink></li>
                </>
              )}
              {!isAuthenticated ? (
                <>
                  <li className="nav-item"><NavLink className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} to="/login">Login</NavLink></li>
                  <li className="nav-item"><Link className="btn btn-agri btn-sm ms-lg-2" to="/register">Register</Link></li>
                </>
              ) : (
                <>
                  <li className="nav-item"><span className="nav-link text-muted small">Hi, {user?.name?.split(' ')[0] || 'Farmer'}</span></li>
                  <li className="nav-item"><button className="btn btn-agri-outline btn-sm" onClick={handleLogout}>Logout</button></li>
                </>
              )}
            </ul>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container d-flex flex-column flex-md-row justify-content-between gap-2">
          <div><strong>AgriProfit AI</strong> ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AI-based crop recommendation & agricultural decision support (Andhra Pradesh focus).</div>
          <div>Module 2 build ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ For academic/demo use</div>
        </div>
      </footer>
    </div>
  );
}

export default AppLayout;
