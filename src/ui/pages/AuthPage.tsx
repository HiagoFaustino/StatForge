import { useState } from 'react';
import { Cloud, Eye, EyeOff, HardDrive, Loader2, Sparkles } from 'lucide-react';
import { useStatForge } from '../context/StatForgeContext';

export function AuthPage() {
  const { mode, signIn, signUp, signInDemo } = useStatForge();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (tab === 'signup' && displayName.trim().length < 2) {
      setError('Informe seu nome ou apelido (mínimo 2 caracteres).');
      return;
    }

    setBusy(true);
    try {
      if (tab === 'login') {
        await signIn({ email: trimmedEmail, password });
      } else {
        await signUp({
          email: trimmedEmail,
          password,
          displayName: displayName.trim(),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na autenticação.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoBusy(true);
    try {
      await signInDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar a Conta Demo.');
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-sf-base px-4 py-8">
      {/* Subtle tactical radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[560px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(34,211,238,0.65) 0%, rgba(168,85,247,0.35) 55%, transparent 75%)',
        }}
      />

      <div className="relative w-full max-w-[420px]">
        {/* Brand header */}
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-sf-inteligencia/45 bg-gradient-to-br from-sf-inteligencia/20 to-sf-disciplina-violet/25 font-mono text-lg font-bold text-sf-disciplina-gold shadow-sf-inteligencia">
            SF
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-sf-text">StatForge</h1>
          <p className="mt-1 text-sm text-sf-text-secondary">
            Evolua atributos reais com disciplina diária.
          </p>
        </div>

        {/* Persistence mode banner */}
        <div
          data-testid="auth-mode-banner"
          className={`mb-4 flex items-start gap-2.5 rounded-[12px] border p-3 text-xs leading-relaxed ${
            mode === 'local'
              ? 'border-sf-disciplina-gold/45 bg-sf-disciplina-gold/10 text-sf-disciplina-gold'
              : 'border-sf-inteligencia/45 bg-sf-inteligencia/10 text-sf-inteligencia'
          }`}
        >
          {mode === 'local' ? (
            <HardDrive className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Cloud className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <p>
            {mode === 'local'
              ? 'Modo Local ativo (sem Supabase configurado). Seus dados ficam salvos isoladamente por conta neste navegador.'
              : 'Conectado ao Supabase (sync na nuvem e RLS ativos).'}
          </p>
        </div>

        {/* Auth Card */}
        <section className="rounded-[16px] border border-sf-border bg-sf-surface p-5 shadow-sf-card">
          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Autenticação"
            className="grid grid-cols-2 gap-1 rounded-[12px] bg-sf-void p-1"
          >
            <button
              type="button"
              role="tab"
              data-testid="auth-tab-login"
              aria-selected={tab === 'login'}
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-[10px] text-sm font-semibold transition-colors ${
                tab === 'login'
                  ? 'bg-sf-elevated text-sf-text'
                  : 'text-sf-text-secondary hover:text-sf-text'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              data-testid="auth-tab-signup"
              aria-selected={tab === 'signup'}
              onClick={() => {
                setTab('signup');
                setError(null);
              }}
              className={`min-h-[44px] rounded-[10px] text-sm font-semibold transition-colors ${
                tab === 'signup'
                  ? 'bg-sf-elevated text-sf-text'
                  : 'text-sf-text-secondary hover:text-sf-text'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
            {error && (
              <div
                role="alert"
                data-testid="auth-error"
                className="rounded-[10px] border border-sf-forca/50 bg-sf-forca/10 px-3 py-2 text-xs font-medium text-sf-forca"
              >
                {error}
              </div>
            )}

            {tab === 'signup' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
                >
                  Nome / Apelido
                </label>
                <input
                  id="auth-name"
                  data-testid="auth-name-input"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ex.: Alex Silva"
                  className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                E-mail
              </label>
              <input
                id="auth-email"
                data-testid="auth-email-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void px-3.5 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-sf-text-secondary"
              >
                Senha
              </label>
              <div className="relative flex items-center">
                <input
                  id="auth-password"
                  data-testid="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="min-h-[44px] w-full rounded-[12px] border border-sf-border bg-sf-void pl-3.5 pr-12 text-sm text-sf-text placeholder:text-sf-text-muted focus:border-sf-inteligencia focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 flex h-11 w-11 items-center justify-center rounded-[12px] text-sf-text-secondary hover:text-sf-text"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="auth-submit-btn"
              disabled={busy || demoBusy}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] bg-sf-inteligencia text-sm font-bold text-sf-void transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{tab === 'login' ? 'Entrar no HUD' : 'Criar minha conta'}</span>
            </button>
          </form>

          {mode === 'local' && (
            <>
              <div className="my-4 flex items-center gap-3 text-xs text-sf-text-muted">
                <span className="h-px flex-1 bg-sf-border" />
                <span>ou</span>
                <span className="h-px flex-1 bg-sf-border" />
              </div>

              <button
                type="button"
                data-testid="auth-demo-btn"
                disabled={busy || demoBusy}
                onClick={handleDemo}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] border border-sf-disciplina-gold/50 bg-gradient-to-r from-sf-disciplina-gold/15 to-sf-disciplina-violet/20 text-sm font-bold text-sf-disciplina-gold transition-colors hover:from-sf-disciplina-gold/25 hover:to-sf-disciplina-violet/30 disabled:opacity-60"
              >
                {demoBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Entrar em Conta Demo</span>
              </button>
            </>
          )}
        </section>

        <p className="mt-4 text-center text-[11px] text-sf-text-muted">
          Força, Inteligência, Energia & Disciplina
        </p>
      </div>
    </main>
  );
}
