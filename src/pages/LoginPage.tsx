import { motion } from 'framer-motion';
import { Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AMBATUBAZZ_EASE } from '../components/motion/Stagger';

type AuthMode = 'login' | 'signup';

export function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'LinkPocket — Sign In';
  }, []);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    navigate('/dashboard');
  };

  return (
    <main className="auth-backdrop-light flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: AMBATUBAZZ_EASE }}
        style={{ boxShadow: 'var(--shadow-modal)' }}
        className="w-full max-w-[410px] rounded-[20px] border border-border bg-surface p-9"
      >
        <div className="mb-7 text-center">
          <div
            style={{
              background: 'linear-gradient(to bottom, var(--bg-surface), var(--bg-subtle))',
            }}
            className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[14px] border border-border text-accent"
          >
            <Link2 className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h1 className="text-[1.625rem] font-semibold tracking-[-0.02em]">LinkPocket</h1>
          <p className="mt-1 text-sm text-secondary">
            Your personal library, cleanly organized.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-[12px] border border-border bg-subtle p-1">
          <button
            type="button"
            onClick={() => handleModeChange('login')}
            className={`cursor-pointer rounded-[9px] py-[0.45rem] text-sm font-medium transition-all ${
              mode === 'login'
                ? 'bg-surface text-primary shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                : 'bg-transparent text-secondary hover:text-primary'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('signup')}
            className={`cursor-pointer rounded-[9px] py-[0.45rem] text-sm font-medium transition-all ${
              mode === 'signup'
                ? 'bg-surface text-primary shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                : 'bg-transparent text-secondary hover:text-primary'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-secondary">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-[0.65rem] text-sm text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
            />
          </div>

          <div className="mb-4">
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-secondary">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-[0.65rem] pr-14 text-sm text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-xs font-medium text-secondary hover:text-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <div className="mb-4">
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-xs font-medium text-secondary"
              >
                Confirm Password
              </label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-[0.65rem] text-sm text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
              />
            </div>
          )}

          {error && (
            <p className="mb-4 rounded-[10px] border border-[#fee2e2] bg-[#fef2f2] px-3 py-2 text-xs text-[#dc2626] dark:border-[#dc2626]/30 dark:bg-[#dc2626]/10 dark:text-[#f87171]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-[12px] bg-accent px-4 py-[0.7rem] text-sm font-medium text-white shadow-[0_2px_10px_rgba(0,113,227,0.25)] transition-all hover:bg-accent-hover active:scale-[0.99]"
          >
            {mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>
      </motion.div>
    </main>
  );
}
