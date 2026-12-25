import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { type FormEvent, useEffect, useState } from 'react';
import { supabase } from './supabase';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

function messageFor(error: { code?: string; message: string }): string {
  if (isAuthRetryableFetchError(error)) return "Can't reach the server. Check your connection and try again.";
  switch (error.code) {
    case 'otp_expired':
      return 'That code is wrong or has expired. Check it or send a new one.';
    case 'email_address_invalid':
    case 'validation_failed':
      return "That email address doesn't look right.";
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Wait a minute and try again.';
    default:
      return 'Something went wrong. Try again.';
  }
}

export function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    setBusy(false);
    if (error) {
      setError(messageFor(error));
      return;
    }
    setCode('');
    setStep('code');
    setWait(RESEND_SECONDS);
  };

  const verify = async (token: string) => {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'email' });
    setBusy(false);
    if (error) setError(messageFor(error));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (step === 'email') void sendCode();
    else void verify(code);
  };

  const changeCode = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(digits);
    setError(null);
    if (digits.length === CODE_LENGTH && digits !== code && !busy) void verify(digits);
  };

  return (
    <main className="auth">
      <h1>Color It</h1>
      {step === 'email' ? (
        <form onSubmit={submit}>
          <p>Color one square a day and watch your year fill in.</p>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            aria-invalid={error !== null}
            aria-describedby={error ? 'error' : undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <p id="error" className="error" role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Sending…' : 'Email me a code'}
          </button>
        </form>
      ) : (
        <form onSubmit={submit}>
          <p>We sent a 6-digit code to {email.trim()}.</p>
          <label htmlFor="code">Code</label>
          <input
            id="code"
            className="input code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            minLength={CODE_LENGTH}
            value={code}
            aria-invalid={error !== null}
            aria-describedby={error ? 'error' : undefined}
            onChange={(e) => changeCode(e.target.value)}
          />
          {error && <p id="error" className="error" role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Checking…' : 'Sign in'}
          </button>
          <div className="auth-actions">
            <button type="button" className="quiet" disabled={busy || wait > 0} onClick={sendCode}>
              {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
            </button>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() => {
                setStep('email');
                setError(null);
              }}
            >
              Change email
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
