'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createRecoveryClient } from '@/lib/supabase/recovery';

type Step = 'email' | 'codice' | 'password' | 'fatto';

const SUBTITLES: Record<Step, string> = {
  email: 'Ti mandiamo un codice per sceglierne una nuova',
  codice: "Inserisci il codice che trovi nell'email",
  password: 'Scegli la nuova password',
  fatto: 'Password aggiornata',
};

function errorMessage(err: { code?: string; message: string; status?: number }): string {
  const msg = err.message.toLowerCase();
  if (err.status === 429 || msg.includes('rate limit')) {
    return 'Troppi tentativi ravvicinati. Aspetta qualche minuto e riprova.';
  }
  if (err.code === 'otp_expired' || msg.includes('expired')) {
    return 'Codice non valido o scaduto. Controllalo o richiedine uno nuovo.';
  }
  if (err.code === 'same_password') return 'La nuova password deve essere diversa da quella attuale.';
  if (err.code === 'weak_password') return 'Password troppo debole. Scegline una più lunga o complessa.';
  if (msg.includes('fetch') || msg.includes('network')) {
    return 'Connessione assente o instabile. Riprova tra poco.';
  }
  return 'Qualcosa è andato storto. Riprova.';
}

/**
 * Recupero password con codice via email, come nell'app: nessun link da aprire.
 * Il template "Reset Password" di Supabase deve contenere {{ .Token }}.
 */
export default function ForgotPasswordPage() {
  const [supabase] = useState(createRecoveryClient);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const cleanEmail = email.trim().toLowerCase();

  async function sendCode(resend = false) {
    setLoading(true);
    setError(null);
    setNotice(null);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setCode('');
    setStep('codice');
    if (resend) setNotice('Nuovo codice inviato. Usa quello più recente.');
  }

  async function verifyCode() {
    setLoading(true);
    setError(null);
    setNotice(null);
    const { error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: code.replace(/\s/g, ''),
      type: 'recovery',
    });
    setLoading(false);
    if (error) return setError(errorMessage(error));
    setStep('password');
  }

  async function savePassword() {
    if (password !== confirm) return setError('Le due password non coincidono.');
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setLoading(false);
      return setError(errorMessage(error));
    }
    // Chiude solo la sessione temporanea del recupero: gli altri dispositivi restano connessi.
    await supabase.auth.signOut({ scope: 'local' });
    setLoading(false);
    setStep('fatto');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step === 'email') sendCode();
    else if (step === 'codice') verifyCode();
    else if (step === 'password') savePassword();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-950 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-xl font-semibold text-slate-100">Password dimenticata</h1>
          <p className="text-sm text-slate-400 mt-1">{SUBTITLES[step]}</p>
        </div>

        {step === 'fatto' ? (
          <div className="card p-6 text-center">
            <p className="text-sm text-slate-400">Ora puoi accedere con la nuova password.</p>
            <Link href="/login" className="btn-primary inline-block mt-4">
              Vai al login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2"
              >
                {error}
              </div>
            )}
            {notice && (
              <div role="status" className="text-sm text-slate-300">
                {notice}
              </div>
            )}

            {step === 'email' && (
              <div>
                <label htmlFor="email" className="block text-sm text-slate-300 mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  className="input-base"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tuonome@esempio.com"
                />
              </div>
            )}

            {step === 'codice' && (
              <>
                <p className="text-sm text-slate-400 break-words">
                  Se esiste un account per <span className="text-slate-200">{cleanEmail}</span>, riceverai
                  un codice tra poco. Controlla anche lo spam.
                </p>
                <div>
                  <label htmlFor="codice" className="block text-sm text-slate-300 mb-1">
                    Codice
                  </label>
                  <input
                    id="codice"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\s*(\d\s*){6,10}"
                    title="Il codice numerico che trovi nell'email"
                    className="input-base"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
              </>
            )}

            {step === 'password' && (
              <>
                <div>
                  <label htmlFor="password" className="block text-sm text-slate-300 mb-1">
                    Nuova password
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="input-base"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="conferma" className="block text-sm text-slate-300 mb-1">
                    Ripeti la password
                  </label>
                  <input
                    id="conferma"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="input-base"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading
                ? 'Attendi…'
                : step === 'email'
                  ? 'Invia il codice'
                  : step === 'codice'
                    ? 'Continua'
                    : 'Salva password'}
            </button>

            {step === 'codice' && (
              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => sendCode(true)}
                  className="text-accent-400 hover:text-accent-300"
                >
                  Invia di nuovo
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setStep('email');
                  }}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Cambia email
                </button>
              </div>
            )}
          </form>
        )}

        {step !== 'fatto' && (
          <p className="text-center text-sm text-slate-400 mt-4">
            <Link href="/login" className="text-accent-400 hover:text-accent-300">
              Torna al login
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
