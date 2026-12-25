import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join(' ');
  return data?.message || fallback;
}

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';
  const sessionMsg = new URLSearchParams(location.search).get('reason') === 'session'
    ? 'Your session expired. Please log in again.'
    : '';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Login failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container section-pad">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6 col-xl-5">
          <div className="info-panel">
            <div className="mb-3">
              <span className="hero-badge">Welcome Back</span>
              <h1 className="h3 mt-3 mb-1" style={{ color: '#183f31', fontWeight: 800 }}>Login to AgriProfit AI</h1>
              <p className="text-muted mb-0">Access your dashboard, farms, and recommendations.</p>
            </div>
            <AlertMessage type="warning" message={sessionMsg} />
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />
            <form onSubmit={onSubmit} noValidate>
              <FormField label="Email address" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" required autoComplete="email" />
              <FormField label="Password" name="password" type="password" value={form.password} onChange={onChange} placeholder="Your password" required autoComplete="current-password" />
              <button type="submit" className="btn btn-agri w-100" disabled={submitting}>
                {submitting ? 'Logging in...' : 'Login'}
              </button>
            </form>
            <div className="d-flex justify-content-between gap-2 mt-3 flex-wrap">
              <Link to="/forgot-password" className="small">Forgot password?</Link>
              <span className="text-muted small">New to AgriProfit AI? <Link to="/register">Create an account</Link></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
