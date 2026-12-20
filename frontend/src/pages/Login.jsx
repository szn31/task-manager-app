import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = {};
    if (!EMAIL_RE.test(values.email.trim())) found.email = 'Enter a valid email address.';
    if (!values.password) found.password = 'Password is required.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const user = await login({ email: values.email.trim(), password: values.password });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setFormError(err.message);
      if (err.details) setErrors(err.details);
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="subtitle">Log in to manage your tasks.</p>
        {formError && <div className="form-error" role="alert">{formError}</div>}
        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" value={values.email} onChange={change}
              aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-err' : undefined} />
            {errors.email && <p className="field-error" id="email-err">{errors.email}</p>}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" value={values.password} onChange={change}
              aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'pw-err' : undefined} />
            {errors.password && <p className="field-error" id="pw-err">{errors.password}</p>}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting && <span className="spinner spinner-sm" aria-hidden="true" />}{submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p className="switch">No account yet? <Link to="/signup">Create one</Link></p>
      </div>
    </main>
  );
}
