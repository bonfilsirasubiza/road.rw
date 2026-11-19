import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, Sparkles } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { MEMBER_HOME, postAuthTarget } from '../utils/authRedirect';
import { LoginField } from '../components/auth/AuthVisuals';
import { LOGIN_GALLERY, LoginShell } from '../components/auth/LoginCinematic';

const REMEMBER_KEY = 'roadnet_remember_email';
const SUCCESS_REDIRECT_MS = 900;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LOGIN_SLIDES = [
  {
    id: 'welcome',
    eyebrow: 'Welcome back',
    headline: ['Pick up where', 'your story paused.'],
    description: 'Sign in to return to your conversations, meaningful matches, and the people waiting to hear from you.',
    steps: ['Continue trusted conversations', 'See who is new and aligned with you', 'Step back into a space that feels familiar'],
    quote: 'A familiar hello can open a brand new chapter.',
    image: LOGIN_GALLERY[0],
  },
  {
    id: 'connection',
    eyebrow: 'Real connection',
    headline: ['One message can', 'change everything.'],
    description: 'Warmth, honesty, and presence travel far. Your next great conversation may be one sign-in away.',
    steps: ['Reply with intention', 'Meet people who value what you value', 'Build momentum, one chat at a time'],
    quote: 'The right people recognize the real you.',
    image: LOGIN_GALLERY[2],
  },
  {
    id: 'trust',
    eyebrow: 'Safe and personal',
    headline: ['A secure return', 'to your world.'],
    description: 'ROAD.NET keeps your journey protected so you can focus on connection, not friction.',
    steps: ['Protected account access', 'Verified, people-first community', 'Designed for confidence and comfort'],
    quote: 'Trust makes room for connection.',
    image: LOGIN_GALLERY[1],
  },
];

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();
  const emailRef = useRef(null);
  const submittingRef = useRef(false);
  const redirectTimer = useRef(null);
  const mountedRef = useRef(true);

  const [email, setEmail] = useState(() => {
    try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; }
  });
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => {
    try { return Boolean(localStorage.getItem(REMEMBER_KEY)); } catch { return false; }
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.title = 'Sign in | ROAD.NET';
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearTimeout(redirectTimer.current);
    };
  }, []);

  const clearFieldError = useCallback((field) => {
    setErrors((cur) => {
      if (!cur[field]) return cur;
      const next = { ...cur };
      delete next[field];
      return next;
    });
  }, []);

  const createRipple = (event) => {
    if (submittingRef.current) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'lgc-ripple';
    ripple.style.left = `${event.clientX ? event.clientX - rect.left : rect.width / 2}px`;
    ripple.style.top = `${event.clientY ? event.clientY - rect.top : rect.height / 2}px`;
    button.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 650);
  };

  const validate = () => {
    const next = {};
    const e = email.trim();
    if (!e) next.email = 'Please enter your email address.';
    else if (!EMAIL_RE.test(e)) next.email = 'Please enter a valid email address.';
    if (!password) next.password = 'Please enter your password.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setMessage('');

    if (!validate()) {
      setStatus('error');
      setMessage('Please check the highlighted fields.');
      submittingRef.current = false;
      return;
    }

    setStatus('loading');
    try {
      const response = await api.post('/auth/login', { identifier: email.trim(), password });
      const token = response.data?.token || response.data?.accessToken;
      try {
        if (token) localStorage.setItem('roadnet_token', token);
        if (response.data?.user) localStorage.setItem('roadnet_user', JSON.stringify(response.data.user));
        if (remember) localStorage.setItem(REMEMBER_KEY, email.trim());
        else localStorage.removeItem(REMEMBER_KEY);
      } catch { /* storage unavailable, continue */ }

      const me = await refreshUser();
      if (!mountedRef.current) return;

      setStatus('success');
      setMessage('Welcome back! Taking you to your dashboard...');
      const destination = postAuthTarget(me || response.data?.user, location.state, MEMBER_HOME);
      redirectTimer.current = window.setTimeout(() => navigate(destination, { replace: true }), SUCCESS_REDIRECT_MS);
    } catch (error) {
      if (!mountedRef.current) return;
      setStatus('error');
      const code = error?.response?.status;
      const serverMessage = typeof error?.response?.data?.message === 'string' ? error.response.data.message : null;
      setMessage(
        code === 401 || code === 403
          ? 'Your email or password is incorrect. Please try again.'
          : serverMessage || 'We could not connect to ROAD.NET. Please try again.',
      );
      submittingRef.current = false;
    }
  };

  return (
    <LoginShell ariaLabel="Sign in to ROAD.NET" slides={LOGIN_SLIDES} gallery={LOGIN_GALLERY}>
      <header className="au-card-head">
        <p className="au-kicker au-kicker-card"><Sparkles size={13} aria-hidden="true" /> Welcome back</p>
        <h2 className="au-title" style={{ marginTop: 10 }}>Sign in to continue</h2>
        <p className="au-subtitle">Return to your conversations, connections, and plans — all in one elegant space.</p>
      </header>

      {message && (
        <div className={`lg-status ${status === 'error' ? 'error' : status === 'success' ? 'success' : ''}`} role={status === 'error' ? 'alert' : 'status'}>
          {status === 'error' && <AlertCircle size={16} aria-hidden="true" />}
          {status === 'success' && <CheckCircle2 size={16} aria-hidden="true" />}
          <span>{message}</span>
        </div>
      )}

      <form className="lg-form" onSubmit={handleSubmit} noValidate>
        <LoginField
          id="login-email"
          label="Email address"
          icon={Mail}
          ref={emailRef}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          value={email}
          error={errors.email}
          onChange={(e) => { setEmail(e.target.value); clearFieldError('email'); }}
        />

        <LoginField
          id="login-password"
          label="Password"
          icon={Lock}
          type="password"
          name="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="Enter your password"
          value={password}
          error={errors.password}
          onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
        />

        <div className="lg-options">
          <label className="lg-checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="lg-forgot">Forgot password?</Link>
        </div>

        <button type="submit" className="lg-submit" onPointerDown={createRipple}>
          <span>Sign in</span><ArrowRight size={18} className="lg-arrow" aria-hidden="true" />
        </button>
      </form>

      <div className="au-divider" aria-hidden="true"><span>or</span></div>

      <p className="lg-footer" style={{ marginTop: 0 }}>
        Don&apos;t have an account? <Link to="/register">Create one</Link>
      </p>
    </LoginShell>
  );
}
