import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';
import { resetPassword } from '../services/authService';

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join(' ');
  return data?.message || fallback;
}

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = useMemo(() => new URLSearchParams(location.search).get('token') || '', [location.search]);
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!token) { setError('Reset token is missing. Please use the reset link from the forgot-password page.'); return; }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) { setError('Password must be at least 8 characters and include a letter and a number.'); return; }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    setSubmitting(true);
    try {
      const data = await resetPassword({ token, password: form.password });
      setSuccess(data.message || 'Password reset successful.');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(getApiError(err, 'Could not reset password.'));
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
              <span className="hero-badge">Set New Password</span>
              <h1 className="h3 mt-3 mb-1" style={{ color: '#183f31', fontWeight: 800 }}>Reset Password</h1>
              <p className="text-muted mb-0">Choose a new password for your account.</p>
            </div>
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />
            <AlertMessage type="success" message={success} />
            {!token && <AlertMessage type="warning" message="Reset token is missing. Request a new reset link." />}
            <form onSubmit={onSubmit} noValidate>
              <FormField label="New password" name="password" type="password" value={form.password} onChange={onChange} placeholder="At least 8 characters" required autoComplete="new-password" />
              <FormField label="Confirm new password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={onChange} placeholder="Re-enter new password" required autoComplete="new-password" />
              <button type="submit" className="btn btn-agri w-100" disabled={submitting || !token}>
                {submitting ? 'Resetting password...' : 'Reset Password'}
              </button>
            </form>
            <p className="text-muted small mt-3 mb-0">
              <Link to="/forgot-password">Request a new reset link</Link> | <Link to="/login">Back to login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
