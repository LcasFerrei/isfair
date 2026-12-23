import { useEffect, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { ArrowLeft, Eye, EyeOff, Info, Loader2, Lock, Mail, MailCheck, User, type IconType } from '../components/icons';
import { AuthError, useAuth, type AuthErrorCode } from '../auth/AuthContext';
import { LanguageMenu } from '../components/Choices';
import { Logo } from '../components/Logo';
import { PhotoCredit } from '../components/PhotoCredit';
import { PLACES } from '../data/places';
import { useI18n, type UiKey } from '../i18n';
import { cn } from '../lib/cn';
import { Link, useRouter } from '../router';

export type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

const ERROR_KEYS: Record<AuthErrorCode, UiKey> = {
  invalidCredentials: 'auth.errInvalidCredentials',
  emailInUse: 'auth.errEmailInUse',
  emailNotConfirmed: 'auth.errEmailNotConfirmed',
  weakPassword: 'auth.errWeakPassword',
  samePassword: 'auth.errSamePassword',
  rateLimit: 'auth.errRateLimit',
  linkExpired: 'auth.errLinkExpired',
  network: 'auth.errNetwork',
  generic: 'auth.errGeneric',
};

const errorKey = (error: unknown) => ERROR_KEYS[error instanceof AuthError ? error.code : 'generic'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;
const SUCCESS_REDIRECT_MS = 900;

type Field = 'name' | 'email' | 'password' | 'terms';
type Errors = Partial<Record<Field | 'form', UiKey>>;

/** 0 a 4: tamanho, maiúsculas e minúsculas, números e símbolos */
function passwordScore(password: string) {
  let score = 0;
  if (password.length >= MIN_PASSWORD) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

export function AuthPage({ mode }: { mode: AuthMode }) {
  return (
    <div className="min-h-dvh bg-white md:grid md:grid-cols-[1fr_1.1fr]">
      <SidePanel />

      <div className="relative flex min-h-dvh flex-col px-5 pb-5 pt-5 sm:px-10 md:py-2">
        {/* No computador o logo fica na foto, e o idioma no canto, sem ocupar altura do formulário */}
        <div className="flex items-center justify-between md:absolute md:end-5 md:top-5">
          <Link to="landing" aria-label="Fairuno" className="md:hidden">
            <Logo />
          </Link>
          <LanguageMenu tone="light" />
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-6 md:py-2">
          {/* key: ao trocar de modo o formulário entra de novo com animação */}
          <div key={mode} className="animate-fade-in">
            {mode === 'forgot' ? <ForgotForm /> : mode === 'reset' ? <ResetForm /> : <CredentialsForm mode={mode} />}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const PHOTO = PLACES.find((p) => p.id === 'kyoto')!;

/** Foto de viagem (só em telas largas) com a mesma placa azul do topo da página inicial. */
function SidePanel() {
  const { t, lang, info } = useI18n();
  const country = new Intl.DisplayNames([info.intl], { type: 'region' }).of(PHOTO.countryCode);
  return (
    <aside className="relative hidden overflow-hidden bg-navy text-white md:block">
      <div className="sticky top-0 flex h-dvh flex-col justify-between overflow-hidden">
        <picture className="absolute inset-0">
          {/* No celular o painel fica escondido: um pixel vazio no lugar, para não baixar a foto à toa */}
          <source media="(max-width: 767px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
          <img
            src={`/places/${PHOTO.id}.webp`}
            alt={`${PHOTO.names[lang]}, ${country}`}
            className="absolute inset-0 h-full w-full object-cover object-[32%_50%] motion-safe:animate-kenburns"
          />
        </picture>
        {/* Sem placa: o logo fica sobre a foto, com o topo escurecido aos poucos só para o branco aparecer no céu claro */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-navy/70 via-navy/30 to-transparent" />
        <Link to="landing" aria-label="Fairuno" className="relative self-start py-6 ps-10">
          <Logo onPhoto />
        </Link>
        <div className="relative me-10 max-w-lg self-start bg-navy pb-6 pe-10 ps-10 pt-8">
          <h2 className="text-balance text-3xl font-bold tracking-tight motion-safe:animate-rise">{t('auth.sideTitle')}</h2>
          <p className="mt-2 text-white/75 motion-safe:animate-rise motion-safe:[animation-delay:120ms]">{t('auth.sideText')}</p>
          <p className="mt-5 border-t border-white/15 pt-3 text-sm font-semibold">
            {PHOTO.names[lang]} <span className="font-normal text-white/75">· {country}</span>
          </p>
          <PhotoCredit place={PHOTO} />
        </div>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Rascunho do cadastro enquanto a pessoa lê os Termos ou a Privacidade e volta.
 * Fica só na memória da página (some ao recarregar ou fechar a aba): nada vai para o armazenamento do aparelho, nem a senha.
 */
const EMPTY_DRAFT = { name: '', email: '', password: '', terms: false, marketing: false };
let signupDraft = { ...EMPTY_DRAFT };

function CredentialsForm({ mode }: { mode: 'login' | 'signup' }) {
  const { t } = useI18n();
  const { signIn, signUp, signInWithGoogle, googleEnabled, resendConfirmation, isLocalOnly } = useAuth();
  const { navigate } = useRouter();
  const isSignup = mode === 'signup';

  const draft = isSignup ? signupDraft : EMPTY_DRAFT;
  const [name, setName] = useState(draft.name);
  const [email, setEmail] = useState(draft.email);
  const [password, setPassword] = useState(draft.password);
  const [terms, setTerms] = useState(draft.terms);
  /** Ofertas por e-mail: opcional e desmarcado (LGPD) */
  const [marketing, setMarketing] = useState(draft.marketing);

  useEffect(() => {
    if (isSignup) signupDraft = { name, email, password, terms, marketing };
  }, [isSignup, name, email, password, terms, marketing]);
  const [errors, setErrors] = useState<Errors>({});
  /** Incrementa a cada erro para o campo "tremer" de novo */
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'confirm'>('idle');
  /** Login barrado por e-mail não confirmado: oferece reenviar o link */
  const [unconfirmed, setUnconfirmed] = useState(false);

  const validate = (): Errors => {
    const next: Errors = {};
    if (isSignup && !name.trim()) next.name = 'auth.errName';
    if (!EMAIL_RE.test(email.trim())) next.email = 'auth.errEmail';
    if (password.length < MIN_PASSWORD) next.password = 'auth.errPassword';
    if (isSignup && !terms) next.terms = 'auth.errTerms';
    return next;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setShakeKey((k) => k + 1);
      return;
    }
    setStatus('loading');
    setUnconfirmed(false);
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(name, email, password, { marketing });
        signupDraft = { ...EMPTY_DRAFT };
        if (needsConfirmation) {
          setStatus('confirm');
          return;
        }
      } else {
        await signIn(email, password);
      }
      setStatus('success');
      window.setTimeout(() => navigate('app'), SUCCESS_REDIRECT_MS);
    } catch (error) {
      setErrors({ form: errorKey(error) });
      setUnconfirmed(error instanceof AuthError && error.code === 'emailNotConfirmed');
      setShakeKey((k) => k + 1);
      setStatus('idle');
    }
  };

  if (status === 'success') return <SuccessState />;
  if (status === 'confirm') return <CheckEmail email={email.trim()} onResend={() => resendConfirmation(email)} />;

  const clear = (field: Field) => setErrors((prev) => ({ ...prev, [field]: undefined, form: undefined }));

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">{t(isSignup ? 'auth.signupTitle' : 'auth.loginTitle')}</h1>
      <p className="mt-2 text-ink-2">{t(isSignup ? 'auth.signupSubtitle' : 'auth.loginSubtitle')}</p>

      {isLocalOnly && (
        <p className="mt-5 flex items-start gap-2 rounded-xl bg-muted px-4 py-3 text-sm text-ink-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" /> {t('auth.localNotice')}
        </p>
      )}

      <form onSubmit={submit} noValidate className={cn('mt-5', isSignup ? 'space-y-3' : 'space-y-4')}>
        {isSignup && (
          <TextField
            icon={User}
            label={t('auth.name')}
            error={errors.name && t(errors.name)}
            shakeKey={shakeKey}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clear('name');
            }}
            placeholder={t('auth.namePlaceholder')}
            autoComplete="name"
            autoFocus
          />
        )}
        <TextField
          icon={Mail}
          label={t('auth.email')}
          error={errors.email && t(errors.email)}
          shakeKey={shakeKey}
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clear('email');
          }}
          placeholder={t('auth.emailPlaceholder')}
          autoComplete="email"
          autoFocus={!isSignup}
          dir="ltr"
        />
        <PasswordField
          value={password}
          onChange={(value) => {
            setPassword(value);
            clear('password');
          }}
          error={errors.password && t(errors.password)}
          shakeKey={shakeKey}
          showStrength={isSignup}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
        />

        {!isSignup && (
          <div className="-mt-1 text-end">
            <Link to="forgot" className="text-sm font-semibold text-ink-2 underline-offset-2 hover:text-ink hover:underline">
              {t('auth.forgot')}
            </Link>
          </div>
        )}

        {isSignup && (
          <div key={errors.terms ? `terms-${shakeKey}` : 'terms'} className={cn(errors.terms && 'animate-shake')}>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => {
                  setTerms(e.target.checked);
                  clear('terms');
                }}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-action"
              />
              <span className={errors.terms ? 'text-abusive-text' : 'text-ink-2'}>{t('auth.acceptTerms')}</span>
            </label>
            {/* Na mesma aba: o voltar dos Termos traz de volta para cá, com o que já foi digitado (signupDraft) */}
            <p className="ms-8 mt-1.5 flex gap-4 text-sm">
              <Link to="terms" className="font-semibold text-ink underline underline-offset-4">
                {t('landing.terms')}
              </Link>
              <Link to="privacy" className="font-semibold text-ink underline underline-offset-4">
                {t('landing.privacy')}
              </Link>
            </p>
          </div>
        )}

        {isSignup && !isLocalOnly && (
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={marketing}
              onChange={(e) => setMarketing(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-action"
            />
            <span className="text-ink-2">{t('auth.marketingOptIn')}</span>
          </label>
        )}

        {errors.form && (
          <div key={`form-${shakeKey}`} role="alert" className="animate-shake rounded-lg border border-abusive-line bg-abusive-soft px-4 py-3 text-sm font-medium text-abusive-text">
            {t(errors.form)}
            {unconfirmed && <ResendButton onResend={() => resendConfirmation(email)} className="mt-2 block" />}
          </div>
        )}

        <button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-action text-lg font-bold text-white transition-colors hover:bg-action-dark disabled:opacity-80"
        >
          {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
          {t(isSignup ? 'auth.signupButton' : 'auth.loginButton')}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-sm text-ink-2">
        <span className="h-px flex-1 bg-line" />
        {t('auth.or')}
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="space-y-2">
        {/* Só aparece quando o login do Google estiver ligado. Leva à tela dele e volta logado para /app */}
        {googleEnabled && (
          <button
            type="button"
            onClick={() =>
              signInWithGoogle().catch((error: unknown) => {
                setErrors({ form: errorKey(error) });
                setShakeKey((k) => k + 1);
              })
            }
            className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line font-semibold transition-colors hover:bg-ground"
          >
            <GoogleIcon />
            {t('auth.google')}
          </button>
        )}
        <Link
          to="app"
          className="flex h-12 w-full items-center justify-center rounded-xl border border-line font-semibold transition-colors hover:bg-ground"
        >
          {t('auth.guest')}
        </Link>
      </div>

      <p className="mt-5 text-center text-ink-2">
        {t(isSignup ? 'auth.hasAccount' : 'auth.noAccount')}{' '}
        <Link to={isSignup ? 'login' : 'signup'} className="font-semibold text-ink underline-offset-2 hover:underline">
          {t(isSignup ? 'auth.loginButton' : 'auth.signupButton')}
        </Link>
      </p>
    </>
  );
}

function ForgotForm() {
  const { t } = useI18n();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<UiKey | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent'>('idle');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) {
      setError('auth.errEmail');
      setShakeKey((k) => k + 1);
      return;
    }
    setStatus('loading');
    try {
      await requestPasswordReset(email.trim());
      setStatus('sent');
    } catch (failure) {
      setError(errorKey(failure));
      setShakeKey((k) => k + 1);
      setStatus('idle');
    }
  };

  return (
    <>
      <Link to="login" className="-ms-2 mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-muted" aria-label={t('auth.backToLogin')}>
        <ArrowLeft className="h-5 w-5 rtl:-scale-x-100" />
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{t('auth.forgotTitle')}</h1>
      <p className="mt-2 text-ink-2">{t('auth.forgotSubtitle')}</p>

      {status === 'sent' ? (
        <div className="mt-8 animate-fade-in text-center">
          <AnimatedCheck />
          <p className="mt-5 text-ink-2">{t('auth.linkSent', { email: email.trim() })}</p>
          <Link to="login" className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-action px-6 font-semibold text-white transition-colors hover:bg-action-dark">
            {t('auth.backToLogin')}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          <TextField
            icon={Mail}
            label={t('auth.email')}
            error={error ? t(error) : undefined}
            shakeKey={shakeKey}
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder={t('auth.emailPlaceholder')}
            autoComplete="email"
            autoFocus
            dir="ltr"
          />
          <button
            type="submit"
            disabled={status === 'loading'}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-action text-lg font-bold text-white transition-colors hover:bg-action-dark disabled:opacity-80"
          >
            {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
            {t('auth.sendLink')}
          </button>
        </form>
      )}
    </>
  );
}

/** Destino do link de "esqueci minha senha": define a nova senha e entra no app. */
function ResetForm() {
  const { t } = useI18n();
  const { user, ready, updatePassword } = useAuth();
  const { navigate } = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<UiKey | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');

  if (status === 'success') return <SuccessState />;

  if (!ready) {
    return (
      <div className="grid place-items-center py-16" aria-busy="true">
        <Loader2 className="h-8 w-8 animate-spin text-ink-3" />
      </div>
    );
  }

  // Sem sessão: o link expirou, já foi usado ou a página foi aberta direto
  if (!user) {
    return (
      <>
        <h1 className="text-3xl font-bold tracking-tight">{t('auth.resetTitle')}</h1>
        <p className="mt-4 rounded-lg border border-abusive-line bg-abusive-soft px-4 py-3 text-sm font-medium text-abusive-text">{t('auth.errLinkExpired')}</p>
        <Link to="forgot" className="mt-6 flex h-14 items-center justify-center rounded-xl bg-action text-lg font-bold text-white transition-colors hover:bg-action-dark">
          {t('auth.sendNewLink')}
        </Link>
      </>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError('auth.errPassword');
      setShakeKey((k) => k + 1);
      return;
    }
    setStatus('loading');
    try {
      await updatePassword(password);
      setStatus('success');
      window.setTimeout(() => navigate('app'), SUCCESS_REDIRECT_MS);
    } catch (failure) {
      setError(errorKey(failure));
      setShakeKey((k) => k + 1);
      setStatus('idle');
    }
  };

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">{t('auth.resetTitle')}</h1>
      <p className="mt-2 text-ink-2">{t('auth.resetSubtitle', { email: user.email })}</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <PasswordField
          value={password}
          onChange={(value) => {
            setPassword(value);
            setError(null);
          }}
          error={error ? t(error) : undefined}
          shakeKey={shakeKey}
          showStrength
          autoComplete="new-password"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-action text-lg font-bold text-white transition-colors hover:bg-action-dark disabled:opacity-80"
        >
          {status === 'loading' && <Loader2 className="h-5 w-5 animate-spin" />}
          {t('auth.resetButton')}
        </button>
      </form>
    </>
  );
}

/** Depois do cadastro: a conta só entra depois do clique no link enviado por e-mail. */
function CheckEmail({ email, onResend }: { email: string; onResend: () => Promise<void> }) {
  const { t } = useI18n();
  return (
    <div className="animate-fade-in text-center" role="status">
      <MailCheck className="mx-auto h-14 w-14 text-action" />
      <h1 className="mt-6 text-2xl font-bold tracking-tight">{t('auth.checkEmailTitle')}</h1>
      <p className="mt-3 text-ink-2">{t('auth.checkEmailText', { email })}</p>
      <p className="mt-2 text-sm text-ink-3">{t('auth.checkEmailSpam')}</p>
      <ResendButton onResend={onResend} className="mt-6" />
      <Link to="login" className="mt-3 flex h-12 items-center justify-center rounded-xl border border-line font-semibold transition-colors hover:bg-ground">
        {t('auth.backToLogin')}
      </Link>
    </div>
  );
}

/** Reenvia o e-mail de confirmação, com espera entre tentativas (o Supabase limita os envios). */
function ResendButton({ onResend, className }: { onResend: () => Promise<void>; className?: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  return (
    <span className={className}>
      <button
        type="button"
        disabled={state === 'sending' || state === 'sent'}
        onClick={() => {
          setState('sending');
          onResend()
            .then(() => setState('sent'))
            .catch(() => setState('error'));
        }}
        className="inline-flex items-center gap-1.5 font-semibold text-ink underline underline-offset-4 disabled:no-underline disabled:opacity-70"
      >
        {state === 'sending' && <Loader2 className="h-4 w-4 animate-spin" />}
        {state === 'sent' ? t('auth.resent') : t('auth.resendEmail')}
      </button>
      {state === 'error' && <span className="mt-1 block text-sm text-abusive-text">{t('auth.errRateLimit')}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ */

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: IconType;
  label: string;
  error?: string;
  shakeKey: number;
  trailing?: ReactNode;
}

function TextField({ icon: Icon, label, error, shakeKey, trailing, id, ...input }: TextFieldProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div key={error ? `err-${shakeKey}` : 'ok'} className={cn(error && 'animate-shake')}>
      <label htmlFor={fieldId} className="text-sm font-semibold">
        {label}
      </label>
      <div
        className={cn(
          'mt-1.5 flex h-12 items-center gap-3 rounded-lg border border-line bg-muted px-4 ring-inset transition-colors focus-within:border-action focus-within:bg-white focus-within:ring-1',
          error ? 'border-abusive ring-1 ring-abusive focus-within:border-abusive focus-within:ring-abusive' : 'focus-within:ring-action',
        )}
      >
        <Icon className={cn('h-5 w-5 shrink-0', error ? 'text-abusive-text' : 'text-ink-3')} />
        <input
          id={fieldId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-3"
          {...input}
        />
        {trailing}
      </div>
      {error && (
        <p id={`${fieldId}-error`} className="mt-1.5 animate-fade-in text-sm font-medium text-abusive-text">
          {error}
        </p>
      )}
    </div>
  );
}

interface PasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  shakeKey: number;
  showStrength: boolean;
  autoComplete: string;
}

function PasswordField({ value, onChange, error, shakeKey, showStrength, autoComplete }: PasswordFieldProps) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const score = passwordScore(value);
  const level = score <= 1 ? 'weak' : score <= 3 ? 'medium' : 'strong';
  const levelColor = level === 'weak' ? 'bg-abusive' : level === 'medium' ? 'bg-tourist' : 'bg-fair';
  const filled = level === 'weak' ? 1 : level === 'medium' ? 2 : 3;

  return (
    <div>
      <TextField
        icon={Lock}
        label={t('auth.password')}
        error={error}
        shakeKey={shakeKey}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        // A regra dos 8 caracteres só interessa a quem está criando a senha
        placeholder={showStrength ? t('auth.passwordPlaceholder') : undefined}
        autoComplete={autoComplete}
        // A senha digitada é sempre da esquerda para a direita; vazio, o campo segue o idioma,
        // senão a dica em árabe ("8 أحرف على الأقل") aparece com o número do lado errado
        dir={value ? 'ltr' : undefined}
        trailing={
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
            className="-me-2 grid h-10 w-10 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-muted-2"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
      />
      {showStrength && value && (
        <div className="mt-2 animate-fade-in">
          <div className="flex gap-1.5">
            {[1, 2, 3].map((i) => (
              <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i <= filled ? levelColor : 'bg-muted-2')} />
            ))}
          </div>
          <p className="mt-1 text-xs text-ink-2">
            {t('auth.strength', {
              level: t(level === 'weak' ? 'auth.strengthWeak' : level === 'medium' ? 'auth.strengthMedium' : 'auth.strengthStrong'),
            })}
          </p>
        </div>
      )}
    </div>
  );
}

function AnimatedCheck() {
  return (
    <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-fair">
      <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden>
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="24"
          className="animate-check-draw"
        />
      </svg>
    </span>
  );
}

function SuccessState() {
  const { t } = useI18n();
  return (
    <div className="animate-fade-in py-10 text-center" role="status">
      <AnimatedCheck />
      <p className="mt-5 text-xl font-bold">{t('auth.success')}</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
    </svg>
  );
}
