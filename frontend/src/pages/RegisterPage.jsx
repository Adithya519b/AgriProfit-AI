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

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setFieldErrors((p) => ({ ...p, [name]: '' }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 8) next.password = 'Password must be at least 8 characters.';
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) next.password = 'Password must include a letter and a number.';
    if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Registration failed. Please try again.'));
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
              <span className="hero-badge">Create Account</span>
              <h1 className="h3 mt-3 mb-1" style={{ color: '#183f31', fontWeight: 800 }}>Register for AgriProfit AI</h1>
              <p className="text-muted mb-0">Create your farmer account to manage farms and get recommendations.</p>
            </div>
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />
            <form onSubmit={onSubmit} noValidate>
              <FormField label="Full name" name="name" value={form.name} onChange={onChange} placeholder="e.g. Ramesh Kumar" error={fieldErrors.name} required autoComplete="name" />
              <FormField label="Email address" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" error={fieldErrors.email} required autoComplete="email" />
              <FormField label="Phone (optional)" name="phone" value={form.phone} onChange={onChange} placeholder="10-digit mobile number" error={fieldErrors.phone} autoComplete="tel" />
              <FormField label="Password" name="password" type="password" value={form.password} onChange={onChange} placeholder="At least 8 characters" error={fieldErrors.password} required autoComplete="new-password" />
              <FormField label="Confirm password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={onChange} placeholder="Re-enter password" error={fieldErrors.confirmPassword} required autoComplete="new-password" />
              <button type="submit" className="btn btn-agri w-100" disabled={submitting}>
                {submitting ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
            <p className="text-muted small mt-3 mb-0">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
