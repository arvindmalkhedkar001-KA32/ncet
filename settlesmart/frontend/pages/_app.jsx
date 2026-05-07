import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import '../globals.css';

function MyApp({ Component, pageProps }) {
  const [isOnline, setIsOnline] = useState(true);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('settlesmart-theme');
    const preferredTheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    setTheme(savedTheme || preferredTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('settlesmart-theme', theme);
  }, [theme]);

  const isDark = theme === 'dark';

  return (
    <div>
      {!isOnline && (
        <div className="fixed left-0 right-0 top-0 z-50 border-b border-yellow-400/40 bg-yellow-500/15 px-4 py-2 text-sm text-yellow-100 backdrop-blur">
          You're offline. Some features may not work.
        </div>
      )}
      <button
        type="button"
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="theme-toggle fixed right-4 top-4 z-50 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-surface/90 text-textwhite shadow-xl shadow-black/20 backdrop-blur transition hover:-translate-y-0.5 hover:border-highlight/70 hover:bg-highlight/10 focus:outline-none focus:ring-2 focus:ring-highlight/40"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>
      <Component {...pageProps} />
    </div>
  );
}

export default MyApp;
