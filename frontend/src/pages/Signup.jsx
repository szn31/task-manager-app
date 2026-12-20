import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const validate = () => {
    const f = {};
    if (!values.name.trim()) f.name = 'Name is required.';
    if (!EMAIL_RE.test(values.email.trim())) f.email = 'Enter a valid email address.';
    if (values.password.length < 8) f.password = 'Password must be at least 8 characters.';
    else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) f.password = 'Password must contain a letter and a number.';
    if (values.confirm !== values.password) f.confirm = 'Passwords do not match.';
    return f;
  };

  const submit = async (e) => {
    e.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const user = await signup({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      toast.success(`Account created. Welcome, ${user.name}!`);
      navigate('/', { replace: true });
    } catch (err) {
      setFormError(err.message);
      if (err.details) setErrors(err.details);
      setSubmitting(false);
    }
  };

  const field = (name, label, type, autoComplete) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} value={values[name]} onChange={change}
        aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `${name}-err` : undefined} />
      {errors[name] && <p className="field-error" id={`${name}-err`}>{errors[name]}</p>}
    </div>
  );

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Create your account</h1>
        <p className="subtitle">Start organising your tasks in seconds.</p>
        {formError && <div className="form-error" role="alert">{formError}</div>}
        <form onSubmit={submit} noValidate>
          {field('name', 'Full name', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', 'password', 'new-password')}
          <p className="hint">At least 8 characters, with a letter and a number.</p>
          {field('confirm', 'Confirm password', 'password', 'new-password')}
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting && <span className="spinner spinner-sm" aria-hidden="true" />}{submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        <p className="switch">Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </main>
  );
}
