import { Link } from 'react-router-dom';

const features = [
  { icon: 'L', title: 'Location-Aware Guidance', text: 'Use farm location and local conditions to support crop planning for Andhra Pradesh regions.' },
  { icon: 'S', title: 'Soil & Weather Insights', text: 'Combine soil inputs and weather data to understand crop suitability before sowing.' },
  { icon: 'P', title: 'Profitability View', text: 'Estimate costs, yield, revenue, and potential profit with clear assumptions (not guarantees).' },
  { icon: 'M', title: 'Market Awareness', text: 'Track available market price information to support better selling and crop decisions.' },
  { icon: 'R', title: 'Explainable Recommendations', text: 'See why a crop is suggested, including risks, water needs, and data limitations.' },
  { icon: 'H', title: 'Farmer-Friendly Design', text: 'Simple, responsive interface designed to work on desktop, tablet, and mobile.' },
];

function LandingPage() {
  return (
    <>
      <section className="hero-section">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="hero-badge">Andhra Pradesh • AI Decision Support</span>
              <h1 className="hero-title">Make smarter crop decisions with <span>AgriProfit AI</span></h1>
              <p className="hero-lead">
                A data-driven agricultural platform that helps farmers evaluate crop suitability, weather conditions,
                cultivation costs, and potential profitability — with clear explanations instead of guesswork.
              </p>
              <div className="d-flex flex-wrap gap-2 mt-4">
                <Link to="/dashboard" className="btn btn-agri">Open Dashboard</Link>
                <a href="#features" className="btn btn-agri-outline">See Features</a>
              </div>
              <p className="text-muted small mt-3 mb-0">
                Module 1 foundation: UI shell + service health checks. Authentication and farm features come next.
              </p>
            </div>
            <div className="col-lg-4">
              <div className="info-panel">
                <h2>What this platform will provide</h2>
                <ul className="mb-0 text-muted ps-3">
                  <li>Crop suitability by soil, weather, and season</li>
                  <li>Yield and profit estimates (labelled)</li>
                  <li>Market price and cost awareness</li>
                  <li>Risk and water-constraint warnings</li>
                  <li>Recommendation history for farmers</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad" id="features">
        <div className="container">
          <h2 className="section-title">Built for practical farming decisions</h2>
          <p className="section-subtitle">Core capabilities planned across the AgriProfit AI modules.</p>
          <div className="row g-3">
            {features.map((f) => (
              <div className="col-md-6 col-lg-4" key={f.title}>
                <div className="feature-card">
                  <div className="feature-icon">{f.icon}</div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default LandingPage;
