import { useEffect, useState } from 'react';

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyMetaScheme(scheme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = scheme || 'light dark';
  }
}

export default function ThemeToggle() {
  const [storedScheme, setStoredScheme] = useState(() => getStoredScheme());
  const [systemScheme, setSystemScheme] = useState(() => getSystemScheme());

  const renderedScheme = storedScheme ?? systemScheme;

  useEffect(() => {
    applyMetaScheme(storedScheme);
  }, [storedScheme]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => setSystemScheme(media.matches ? 'dark' : 'light');
    const onStorage = (e) => {
      if (e.key === 'color-scheme') {
        setStoredScheme(getStoredScheme());
      }
    };

    media.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  function handleToggle() {
    const target = renderedScheme === 'dark' ? 'light' : 'dark';
    const currentSystem = getSystemScheme();

    try {
      if (target === currentSystem) {
        localStorage.removeItem('color-scheme');
        setStoredScheme(null);
      } else {
        localStorage.setItem('color-scheme', target);
        setStoredScheme(target);
      }
    } catch {
      setStoredScheme(target === currentSystem ? null : target);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-sm theme-toggle"
      onClick={handleToggle}
      aria-label={renderedScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <span className="icon-sun" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
        </svg>
      </span>
      <span className="icon-moon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z" />
        </svg>
      </span>
      <span>{renderedScheme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
}
