import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Check, Lock, Mail, User as UserIcon, Sparkles } from 'lucide-react';

import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  intendedDestination, rememberIntended, sanitizeReturnTo,
} from '../utils/authRedirect';
import {
  USERNAME_RE, EMAIL_RE, PASSWORD_RULES, passwordStrength,
  validateUsername, validateEmail, validatePassword,
} from '../utils/validation';
import { AuthJourneyShell } from '../components/auth/AuthJourneyShell';
import { LoginField } from '../components/auth/AuthVisuals';

const SUCCESS_REDIRECT_MS = 900;

const STEPS = [
  { key: 'account', label: 'Account', title: 'Create your account', subtitle: 'Choose a username and email to get started.' },
  { key: 'password', label: 'Password', title: 'Secure your account', subtitle: 'A strong password keeps your conversations safe.' },
  { key: 'review', label: 'Review', title: 'Review and create', subtitle: 'One last look, then you are on your way.' },
];

function useDebouncedCheck(value, pattern, endpoint) {
  const [state, setState] = useState({ status: 'idle', message: '' });
  const timer = useRef(null);
  const seq = useRef(0);

  useEffect(() => {
    const v = (value || '').trim();
    clearTimeout(timer.current);
    if (!v || !pattern.test(v)) { setState({ status: 'idle', message: '' }); return undefined; }
    setState((s) => (s.status === 'checking' ? s : { status: 'checking', message: '' }));
    timer.current = setTimeout(async () => {
      const id = ++seq.current;
      try {
        const { data } = await api.get(endpoint, { params: { [endpoint.includes('username') ? 'username' : 'email']: v } });
        if (seq.current !== id) return;
        setState(data.available ? { status: 'ok', message: 'Available' } : { status: 'taken', message: 'Already taken - choose another' });
      } catch {
        if (seq.current === id) setState({ status: 'idle', message: '' });
      }
    }, 500);
    return () => clearTimeout(timer.current);
  }, [value, endpoint, pattern]);

  return state;
}

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const toast = useToast();

  const submittingRef = useRef(false);
  const mountedRef = useRef(true);
  const redirectTimer = useRef(null);

  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const usernameCheck = useDebouncedCheck(form.username, USERNAME_RE, '/auth/check-username');
  const emailCheck = useDebouncedCheck(form.email, EMAIL_RE, '/auth/check-email');
  const strength = passwordStrength(form.password);

  useEffect(() => {
    document.title = 'Create account | ROAD.NET';
    mountedRef.current = true;
    return () => { mountedRef.current = false; window.clearTimeout(redirectTimer.current); };
  }, []);

  const update = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }, []);

  const clearFieldError = useCallback((field) => {
    setErrors((cur) => {
      if (!cur[field]) return cur;
      const next = { ...cur }; delete next[field]; return next;
    });
  }, []);


  const validateStep = (index) => {
    const e = {};
    if (index === 0) {
      const uq = validateUsername(form.username);
      if (!uq.valid) e.username = uq.message;
      else if (usernameCheck.status === 'taken') e.username = usernameCheck.message;
      const eq = validateEmail(form.email);
      if (!eq.valid) e.email = eq.message;
      else if (emailCheck.status === 'taken') e.email = emailCheck.message;
    }
    if (index === 1) {
      const pq = validatePassword(form.password);
      if (!pq.valid) e.password = pq.message;
      if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match';
    }
    return e;
  };

  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (Object.keys(e).length) {
      setStatus('error'); setMessage('Please check the highlighted fields.'); return;
    }
    setMessage(''); setStatus('idle');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const back = () => {
    setErrors({}); setMessage(''); setStatus('idle');
    setStep((s) => Math.max(s - 1, 0));
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (submittingRef.current) return;

    if (step !== STEPS.length - 1) { next(); return; }

    submittingRef.current = true;
    setMessage('');

    const step0 = validateStep(0);
    const step1 = validateStep(1);
    const e = { ...step0, ...step1 };
    setErrors(e);
    if (Object.keys(e).length) {
      setStep(Object.keys(step0).length ? 0 : 1);
      setStatus('error'); setMessage('Please check the highlighted fields.');
      submittingRef.current = false;
      return;
    }

    setStatus('loading');
    try {
      const displayName = '';
      const { data } = await api.post('/auth/register', {
        username: (form.username ?? '').trim(),
        email: (form.email ?? '').trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        displayName,
        accountType: 'INDIVIDUAL',
      });
      if (!mountedRef.current) return;

      login(data);
      toast.success('Welcome to ROAD.NET!', { title: 'Account created' });
      rememberIntended(
        sanitizeReturnTo(searchParams.get('redirect')) || intendedDestination(location.state)
      );

      setStatus('success');
      setMessage('Account created! Sending you to verify your email...');
      redirectTimer.current = window.setTimeout(() => {
        navigate(`/verify-email?email=${encodeURIComponent((form.email ?? '').trim())}&sent=1`);
      }, SUCCESS_REDIRECT_MS);
    } catch (error) {
      if (!mountedRef.current) return;
      setStatus('error');
      setMessage(error?.message || 'Could not create your account. Please try again.');

      submittingRef.current = false;
    }
  };

  const active = STEPS[step];

  return (
    <AuthJourneyShell journey="register" ariaLabel="Create your ROAD.NET account">
      <div className="aj-head au-card-head">
        <span className="au-kicker-card"><Sparkles size={13} aria-hidden="true" /> Join ROAD.NET</span>
        <h1 className="au-title" style={{ marginTop: 10 }}>{active.title}</h1>
        <p className="au-subtitle">{active.subtitle}</p>
      </div>

      <ol className="lg-wizard-steps" aria-label="Registration progress">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s.key}>
              <span className={`lg-step-dot ${done ? 'done' : current ? 'active' : ''}`}>
                {done ? <Check size={14} aria-hidden="true" /> : i + 1}
              </span>
              <span className={`lg-step-label ${current ? 'active' : ''}`}>{s.label}</span>
              {i < STEPS.length - 1 && <span className={`lg-step-line ${done ? 'done' : ''}`} />}
            </li>
          );
        })}
      </ol>

      {message && (
        <div className={`lg-status ${status === 'error' ? 'error' : status === 'success' ? 'success' : ''}`} role={status === 'error' ? 'alert' : 'status'}>
          {status === 'error' && <AlertCircle size={16} aria-hidden="true" />}
          {status === 'success' && <CheckCircle2 size={16} aria-hidden="true" />}
          <span>{message}</span>
        </div>
      )}

      <form className="lg-form" onSubmit={submit} noValidate>
        {step === 0 && (
          <>
            <div>
              <LoginField
                id="reg-username" label="Username" icon={UserIcon}
                name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
                placeholder="Choose a username" value={form.username}
                error={errors.username}
                onChange={(ev) => { update(ev); clearFieldError('username'); }}
              />
              {!errors.username && usernameCheck.status === 'checking' && <p className="lg-hint">Checking availability...</p>}
              {!errors.username && usernameCheck.status === 'ok' && <p className="lg-hint"><Check size={12} aria-hidden="true" /> Username available</p>}
              {!errors.username && usernameCheck.status === 'taken' && <p className="lg-error"><AlertCircle size={14} aria-hidden="true" /> {usernameCheck.message}</p>}
            </div>

            <div>
              <LoginField
                id="reg-email" label="Email address" icon={Mail}
                type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false}
                placeholder="you@example.com" value={form.email}
                error={errors.email}
                onChange={(ev) => { update(ev); clearFieldError('email'); }}
              />
              {!errors.email && emailCheck.status === 'checking' && <p className="lg-hint">Checking availability...</p>}
              {!errors.email && emailCheck.status === 'ok' && <p className="lg-hint"><Check size={12} aria-hidden="true" /> Email available</p>}
              {!errors.email && emailCheck.status === 'taken' && <p className="lg-error"><AlertCircle size={14} aria-hidden="true" /> {emailCheck.message}</p>}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <LoginField
              id="reg-password" label="Password" icon={Lock}
              type="password" name="password" autoComplete="new-password"
              placeholder="Create a strong password" value={form.password}
                error={errors.password}
                onChange={(ev) => { update(ev); clearFieldError('password'); if (errors.confirmPassword) clearFieldError('confirmPassword'); }}
              />

            {form.password && (
              <>
                <div className="lg-strength" aria-hidden="true">
                  {PASSWORD_RULES.map((r, i) => (
                    <span key={i} className={`bar ${r.check(form.password) ? 'ok' : ''}`} />
                  ))}
                  <span className={`score ${strength >= 4 ? 'hi' : ''}`}>{strength}/4</span>
                </div>
                <div className="lg-rules">
                  {PASSWORD_RULES.map((r) => {
                    const ok = r.check(form.password);
                    return (
                      <span key={r.label} className={ok ? 'ok' : ''}>
                        <Check size={12} aria-hidden="true" /> {r.label}
                      </span>
                    );
                  })}
                </div>
              </>
            )}

            <LoginField
              id="reg-confirmPassword" label="Confirm password" icon={Lock}
              type="password" name="confirmPassword" autoComplete="new-password"
              placeholder="Re-enter your password" value={form.confirmPassword}
                error={errors.confirmPassword}
                onChange={(ev) => { update(ev); clearFieldError('confirmPassword'); }}
              />
          </>
        )}

        {step === 2 && (
          <dl className="lg-review">
            <div className="row"><dt>Username</dt><dd>{form.username || '—'}</dd></div>
            <div className="row"><dt>Email</dt><dd>{form.email || '—'}</dd></div>
            <div className="row"><dt>Password</dt><dd>{'•'.repeat(Math.min(12, form.password.length || 8))}</dd></div>
          </dl>
        )}

        <div className="lg-row">
          {step > 0 && (
            <button type="button" onClick={back} className="lg-back">
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
          )}
          <button type="submit" className="lg-submit">
            {step < STEPS.length - 1 ? (
              <><span>Continue</span><ArrowRight size={18} className="lg-arrow" aria-hidden="true" /></>
            ) : (
              <><span>Create account</span><ArrowRight size={18} className="lg-arrow" aria-hidden="true" /></>
            )}
          </button>
        </div>
      </form>

      <p className="lg-footer">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthJourneyShell>
  );
}
