import { useState } from 'react';
import { Link } from 'react-router-dom';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';
import { forgotPassword } from '../services/authService';

function getApiError(err, fallback) {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.map((e) => e.message).join(' ');
  return data?.message || fallback;
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setResult(null);
    setSubmitting(true);
    try {
      const data = await forgotPassword({ email: email.trim() });
      setResult(data);
    } catch (err) {
      setError(getApiError(err, 'Could not process password reset request.'));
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
              <span className="hero-badge">Password Reset</span>
              <h1 className="h3 mt-3 mb-1" style={{ color: '#183f31', fontWeight: 800 }}>Forgot your password?</h1>
              <p className="text-muted mb-0">Enter your account email to generate a reset link.</p>
            </div>
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />
            {result && <AlertMessage type="success" message={result.message} />}
            {result?.emailSent === true && <div className="alert alert-success py-2 small">Reset link sent to your email. Please check inbox/spam.</div>}
            <form onSubmit={onSubmit} noValidate>
              <FormField label="Email address" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email" />
              <button type="submit" className="btn btn-agri w-100" disabled={submitting}>
                {submitting ? 'Sending reset link...' : 'Send Reset Link'}
              </button>
            </form>

            {result?.devResetUrl && (
              <div className="mt-3 p-3 rounded border bg-light small">
                <div className="fw-semibold mb-1">Development reset link (email not configured/sent):</div>
                <div className="text-break"><Link to={`/reset-password?token=${encodeURIComponent(result.devResetToken)}`}>{result.devResetUrl}</Link></div>
                <div className="text-muted mt-2">This link is shown only in development mode and expires in {result.expiresInMinutes || 30} minutes.</div>
              </div>
            )}

            <p className="text-muted small mt-3 mb-0">
              Remembered your password? <Link to="/login">Back to login</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
