import { useState } from 'react';
import { Navigate, useLocation, useNavigate, type RouteObject } from 'react-router-dom';
import { Briefcase, CheckCircle2, Eye, EyeOff, GraduationCap, KeyRound, Lock, Mail, ShieldCheck, TimerReset, Users } from 'lucide-react';
import { Avatar, Badge, Button, Checkbox, ChevronEnd, Dialog, IconButton, IconTile, Notice, TextField, toast, useAction, useDisclosure } from '@/components';
import { useL, useT } from '@/i18n';
import { resetDemo, useDb } from '@/state/db';
import { DEMO_EMAIL, useSession } from '@/state/session';
import { AuthFrame, CodeInput } from './parts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Where to land after authenticating: the screen that was requested, else Home. */
function useLanding() {
  const location = useLocation();
  const returnTo = useSession((s) => s.returnTo);
  const from = (location.state as { from?: string } | null)?.from;
  return returnTo ?? (from && from !== '/login' ? from : '/home');
}

function PasswordField({ value, onChange, label, error, autoComplete = 'current-password', hint }: { value: string; onChange: (v: string) => void; label: string; error?: string; autoComplete?: string; hint?: string }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <TextField
      label={label}
      type={show ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      icon={Lock}
      error={error}
      hint={hint}
      autoComplete={autoComplete}
      dir="ltr"
      className="text-start"
      trailing={<IconButton icon={show ? EyeOff : Eye} label={t(show ? 'auth.hidePassword' : 'auth.showPassword')} size={18} onClick={() => setShow((v) => !v)} />}
    />
  );
}

/* ───────────── A2 — Login ───────────── */

function Login() {
  const t = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const status = useSession((s) => s.status);
  const remembered = useSession((s) => s.remember);
  const lastEmail = useSession((s) => s.email);
  const twoFactor = useDb((s) => s.security.twoFactorEnabled);
  const landing = useLanding();
  const [email, setEmail] = useState(remembered ? lastEmail : '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(remembered);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const reset = useDisclosure();

  const proceed = (mail: string, multiRole = false) => {
    const state = { email: mail, remember, landing, from: (location.state as { from?: string } | null)?.from };
    if (twoFactor) navigate('/two-factor', { state: { ...state, multiRole } });
    else if (multiRole) navigate('/role', { state });
    else {
      useSession.getState().signIn(mail, remember);
      navigate(landing, { replace: true });
    }
  };

  const signIn = useAction(() => proceed(email.trim()), { delay: 700 });
  const demo = useAction(() => proceed(DEMO_EMAIL), { delay: 500 });

  if (status === 'signedIn') return <Navigate to="/home" replace />;

  const submit = () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = t('auth.errors.email');
    if (!password) next.password = t('auth.errors.passwordRequired');
    setErrors(next);
    if (!Object.keys(next).length) void signIn.run();
  };

  return (
    <AuthFrame
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
      footer={
        <div className="space-y-1">
          <p className="text-caption text-ink3">{t('auth.login.prototypeNote')}</p>
          <div className="flex items-center justify-center gap-4">
            <button type="button" onClick={reset.show} className="min-h-[44px] text-caption font-semibold text-cyan-ink">
              {t('auth.login.resetDemo')}
            </button>
            <button type="button" onClick={() => navigate('/demo')} className="min-h-[44px] text-caption font-semibold text-cyan-ink">
              {t('auth.login.demoControls')}
            </button>
          </div>
        </div>
      }
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <TextField label={t('auth.email')} type="email" inputMode="email" autoComplete="username" icon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} placeholder="name@school.example" dir="ltr" className="text-start" />
        <PasswordField label={t('auth.password')} value={password} onChange={setPassword} error={errors.password} />
        <div className="flex items-center justify-between gap-3">
          <Checkbox checked={remember} onChange={setRemember}>
            {t('auth.login.remember')}
          </Checkbox>
          <button type="button" onClick={() => navigate('/forgot-password', { state: { email } })} className="min-h-[48px] shrink-0 text-caption font-semibold text-cyan-ink">
            {t('auth.login.forgot')}
          </button>
        </div>
        <Button type="submit" block size="lg" loading={signIn.pending} disabled={demo.pending}>
          {t('auth.login.submit')}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-caption text-ink3">
        <span className="h-px flex-1 bg-line" />
        {t('auth.login.or')}
        <span className="h-px flex-1 bg-line" />
      </div>

      <button type="button" disabled={demo.pending || signIn.pending} onClick={() => void demo.run()} className="press flex w-full items-center gap-3 rounded-card border border-line2 bg-surface p-3.5 text-start active:bg-sunken">
        <Avatar name="Ahmed Mansour" tone="orange" size={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-ink">{t('auth.login.demoTitle')}</span>
          <span className="block truncate text-caption text-ink3">{t('auth.login.demoBody')}</span>
        </span>
        {demo.pending ? <Badge tone="info">{t('auth.login.signingIn')}</Badge> : <ChevronEnd />}
      </button>
      <button type="button" onClick={() => proceed(DEMO_EMAIL, true)} className="mt-2 min-h-[48px] w-full text-center text-caption font-semibold text-cyan-ink">
        {t('auth.login.multiRole')}
      </button>

      <Dialog
        open={reset.open}
        onClose={reset.hide}
        icon={TimerReset}
        title={t('auth.reset.demoTitle')}
        body={t('auth.reset.demoBody')}
        confirmLabel={t('auth.login.resetDemo')}
        onConfirm={() => {
          resetDemo();
          reset.hide();
          toast(t('presentation.toast.reset'), { tone: 'success' });
        }}
      />
    </AuthFrame>
  );
}

/* ───────────── Two-factor step ───────────── */

interface PendingAuth {
  email: string;
  remember: boolean;
  landing: string;
  multiRole?: boolean;
}

function TwoFactor() {
  const t = useT();
  const navigate = useNavigate();
  const pending = useLocation().state as PendingAuth | null;
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const [error, setError] = useState(false);

  const verify = useAction(
    () => {
      const ok = backup ? backupCode.trim().length >= 6 : code.length === 6;
      if (!ok || !pending) {
        setError(true);
        return;
      }
      if (pending.multiRole) navigate('/role', { state: pending, replace: true });
      else {
        useSession.getState().signIn(pending.email, pending.remember);
        navigate(pending.landing, { replace: true });
      }
    },
    { delay: 600 },
  );

  if (!pending) return <Navigate to="/login" replace />;

  return (
    <AuthFrame title={t('auth.twoFactor.title')} subtitle={t('auth.twoFactor.subtitle')}>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <IconTile icon={ShieldCheck} tone="cyan" size={44} />
          <p className="min-w-0 flex-1 truncate text-caption text-ink2" dir="ltr">
            {pending.email}
          </p>
        </div>
        {backup ? (
          <TextField label={t('auth.twoFactor.backupLabel')} value={backupCode} onChange={(e) => setBackupCode(e.target.value)} error={error ? t('auth.errors.code') : undefined} dir="ltr" autoFocus />
        ) : (
          <div className="space-y-2">
            <CodeInput
              label={t('auth.twoFactor.codeLabel')}
              value={code}
              onChange={(v) => {
                setCode(v);
                setError(false);
              }}
              error={error}
              autoFocus
            />
            {error && <p className="text-caption text-danger-ink">{t('auth.errors.code')}</p>}
          </div>
        )}
        <Notice tone="info" icon={KeyRound}>
          {t('auth.twoFactor.hint')}
        </Notice>
        <Button block size="lg" loading={verify.pending} onClick={() => void verify.run()}>
          {t('auth.twoFactor.verify')}
        </Button>
        <div className="flex items-center justify-between">
          <button type="button" className="min-h-[48px] text-caption font-semibold text-cyan-ink" onClick={() => setBackup((v) => !v)}>
            {t(backup ? 'auth.twoFactor.useApp' : 'auth.twoFactor.useBackup')}
          </button>
          <button type="button" className="min-h-[48px] text-caption font-semibold text-ink3" onClick={() => navigate('/login', { replace: true })}>
            {t('auth.backToLogin')}
          </button>
        </div>
      </div>
    </AuthFrame>
  );
}

/* ───────────── A4 — Role selection ───────────── */

function RoleSelect() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const pending = useLocation().state as PendingAuth | null;
  const learner = useDb((s) => s.learner);
  const choose = useAction(
    () => {
      if (!pending) return;
      useSession.getState().signIn(pending.email, pending.remember);
      navigate(pending.landing, { replace: true });
    },
    { delay: 450 },
  );
  if (!pending) return <Navigate to="/login" replace />;

  const other = [
    { icon: Users, key: 'guardian' },
    { icon: Briefcase, key: 'teacher' },
  ];
  return (
    <AuthFrame title={t('auth.role.title')} subtitle={t('auth.role.subtitle')}>
      <div className="space-y-3">
        <button type="button" onClick={() => void choose.run()} disabled={choose.pending} className="press flex w-full items-center gap-3 rounded-card border-2 border-orange bg-tint-orange p-4 text-start">
          <IconTile icon={GraduationCap} tone="navy" size={44} />
          <span className="min-w-0 flex-1">
            <span className="block text-body font-semibold text-ink">{t('auth.role.learner')}</span>
            <span className="block truncate text-caption text-ink2">{`${L(learner.name)} · ${L(learner.grade)}`}</span>
          </span>
          {choose.pending ? <Badge tone="info">{t('auth.login.signingIn')}</Badge> : <ChevronEnd className="text-orange-ink" />}
        </button>
        {other.map(({ icon, key }) => (
          <div key={key} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4 opacity-70">
            <IconTile icon={icon} tone="slate" size={44} />
            <span className="min-w-0 flex-1">
              <span className="block text-body font-semibold text-ink">{t(`auth.role.${key}`)}</span>
              <span className="block text-caption text-ink3">{t(`auth.role.${key}Hint`)}</span>
            </span>
            <Lock size={18} className="text-ink4" aria-hidden />
          </div>
        ))}
        <button type="button" className="min-h-[48px] w-full text-center text-caption font-semibold text-ink3" onClick={() => navigate('/login', { replace: true })}>
          {t('auth.backToLogin')}
        </button>
      </div>
    </AuthFrame>
  );
}

/* ───────────── A3 — Forgot / reset password ───────────── */

function ForgotPassword() {
  const t = useT();
  const navigate = useNavigate();
  const initial = (useLocation().state as { email?: string } | null)?.email ?? '';
  const [email, setEmail] = useState(initial);
  const [error, setError] = useState<string>();
  const send = useAction(() => navigate('/reset-password', { state: { email: email.trim() } }), { delay: 800, success: t('auth.forgot.sent') });
  return (
    <AuthFrame title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!EMAIL_RE.test(email.trim())) return setError(t('auth.errors.email'));
          setError(undefined);
          void send.run();
        }}
      >
        <TextField label={t('auth.email')} type="email" inputMode="email" icon={Mail} value={email} onChange={(e) => setEmail(e.target.value)} error={error} dir="ltr" className="text-start" autoFocus />
        <Button type="submit" block size="lg" loading={send.pending}>
          {t('auth.forgot.submit')}
        </Button>
        <button type="button" className="min-h-[48px] w-full text-center text-caption font-semibold text-cyan-ink" onClick={() => navigate('/login', { replace: true })}>
          {t('auth.backToLogin')}
        </button>
      </form>
    </AuthFrame>
  );
}

function ResetPassword() {
  const t = useT();
  const navigate = useNavigate();
  const email = (useLocation().state as { email?: string } | null)?.email;
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ code?: boolean; password?: string; confirm?: string }>({});
  const [done, setDone] = useState(false);
  const save = useAction(() => setDone(true), { delay: 800 });

  if (!email) return <Navigate to="/forgot-password" replace />;

  if (done)
    return (
      <AuthFrame title={t('auth.reset.doneTitle')} subtitle={t('auth.reset.doneBody')}>
        <div className="flex flex-col items-center gap-6 pt-4">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-tint-green text-success-ink animate-pop-in">
            <CheckCircle2 size={34} aria-hidden />
          </span>
          <Button block size="lg" onClick={() => navigate('/login', { replace: true })}>
            {t('auth.backToLogin')}
          </Button>
        </div>
      </AuthFrame>
    );

  const submit = () => {
    const next: typeof errors = {};
    if (code.length !== 6) next.code = true;
    if (password.length < 8 || !/\d/.test(password) || !/\p{L}/u.test(password)) next.password = t('auth.errors.passwordWeak');
    if (confirm !== password) next.confirm = t('auth.errors.passwordMismatch');
    setErrors(next);
    if (!Object.keys(next).length) void save.run();
  };

  return (
    <AuthFrame title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle', { email })}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="space-y-2">
          <p className="text-caption font-semibold text-ink2">{t('auth.reset.codeLabel')}</p>
          <CodeInput label={t('auth.reset.codeLabel')} value={code} onChange={setCode} error={errors.code} autoFocus />
          {errors.code ? <p className="text-caption text-danger-ink">{t('auth.errors.code')}</p> : <p className="text-caption text-ink3">{t('auth.reset.codeHint')}</p>}
        </div>
        <PasswordField label={t('auth.reset.newPassword')} value={password} onChange={setPassword} error={errors.password} autoComplete="new-password" hint={t('auth.reset.rules')} />
        <PasswordField label={t('auth.reset.confirmPassword')} value={confirm} onChange={setConfirm} error={errors.confirm} autoComplete="new-password" />
        <Button type="submit" block size="lg" loading={save.pending}>
          {t('auth.reset.submit')}
        </Button>
      </form>
    </AuthFrame>
  );
}

/* ───────────── Session expired ───────────── */

function SessionExpired() {
  const t = useT();
  const L = useL();
  const navigate = useNavigate();
  const status = useSession((s) => s.status);
  const email = useSession((s) => s.email);
  const remember = useSession((s) => s.remember);
  const returnTo = useSession((s) => s.returnTo);
  const learner = useDb((s) => s.learner);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const resume = useAction(
    () => {
      const target = returnTo ?? '/home';
      useSession.getState().signIn(email, remember);
      navigate(target, { replace: true });
    },
    { delay: 600, success: t('auth.expired.welcomeBack') },
  );

  if (status === 'signedIn') return <Navigate to="/home" replace />;
  if (status === 'signedOut') return <Navigate to="/login" replace />;

  return (
    <AuthFrame title={t('auth.expired.title')} subtitle={t('auth.expired.subtitle')}>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!password) return setError(t('auth.errors.passwordRequired'));
          setError(undefined);
          void resume.run();
        }}
      >
        <div className="flex items-center gap-3 rounded-card border border-line bg-app p-3.5">
          <Avatar name={L(learner.name)} avatar={learner.avatar} tone="orange" size={44} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body font-semibold text-ink">{L(learner.name)}</span>
            <span className="block truncate text-caption text-ink3" dir="ltr">
              {email}
            </span>
          </span>
        </div>
        <PasswordField label={t('auth.password')} value={password} onChange={setPassword} error={error} />
        <Notice tone="info" icon={KeyRound}>
          {t('auth.expired.note')}
        </Notice>
        <Button type="submit" block size="lg" loading={resume.pending}>
          {t('auth.expired.submit')}
        </Button>
        <button
          type="button"
          className="min-h-[48px] w-full text-center text-caption font-semibold text-ink3"
          onClick={() => {
            useSession.getState().signOut();
            navigate('/login', { replace: true });
          }}
        >
          {t('auth.expired.switchAccount')}
        </button>
      </form>
    </AuthFrame>
  );
}

export const authRoutes: RouteObject[] = [
  { path: '/login', element: <Login /> },
  { path: '/two-factor', element: <TwoFactor /> },
  { path: '/role', element: <RoleSelect /> },
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },
  { path: '/session-expired', element: <SessionExpired /> },
];
