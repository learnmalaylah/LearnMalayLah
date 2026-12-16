import { Smartphone, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const STORAGE_KEY = 'learnmalaylah_phone_preview';
const CHANGE_EVENT = 'lml-phone-preview-change';

const DEVICE_PRESETS = [
  { label: '320×568', width: 320, height: 568 },
  { label: '375×812', width: 375, height: 812 },
  { label: '390×844', width: 390, height: 844 },
  { label: '430×932', width: 430, height: 932 },
] as const;

function readPhoneModeSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  if (search.get('preview') === 'mobile' || hash.startsWith('#/phone') || hash.startsWith('#/mobile')) {
    return true;
  }
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function subscribePhoneMode(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener('hashchange', callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener('hashchange', callback);
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function setPhonePreviewMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function MobilePreviewShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const storedPhoneMode = useSyncExternalStore(
    subscribePhoneMode,
    readPhoneModeSnapshot,
    () => false,
  );
  const [presetIdx, setPresetIdx] = useState(2); // default 390×844

  const isPhoneRoute = location.pathname === '/phone' || location.pathname === '/mobile';
  const isPhoneMode = isPhoneRoute || storedPhoneMode;

  useEffect(() => {
    if (isPhoneRoute) {
      setPhonePreviewMode(true);
      navigate('/learn', { replace: true });
    }
  }, [isPhoneRoute, navigate]);

  useEffect(() => {
    if (isPhoneMode) {
      document.documentElement.setAttribute('data-preview', 'mobile');
    } else {
      document.documentElement.removeAttribute('data-preview');
    }
    return () => {
      document.documentElement.removeAttribute('data-preview');
    };
  }, [isPhoneMode]);

  const exitPhoneMode = () => {
    setPhonePreviewMode(false);
    if (isPhoneRoute) {
      navigate('/learn', { replace: true });
    }
  };

  if (!isPhoneMode) {
    return <>{children}</>;
  }

  const preset = DEVICE_PRESETS[presetIdx];

  return (
    <div className="phone-preview-backdrop">
      <div className="phone-preview-toolbar" role="group" aria-label="Phone preview size">
        <span className="phone-preview-title">
          <Smartphone size={15} aria-hidden="true" />
          <span>Phone View</span>
        </span>
        {DEVICE_PRESETS.map((item, idx) => (
          <button
            key={item.label}
            type="button"
            className={`phone-size-btn ${presetIdx === idx ? 'active' : ''}`}
            onClick={() => setPresetIdx(idx)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          className="phone-size-btn"
          onClick={exitPhoneMode}
          aria-label="Exit phone preview and return to full width"
        >
          <X size={13} aria-hidden="true" />
          <span>Full Width</span>
        </button>
      </div>

      <div className="phone-preview-bezel">
        <div
          className={`phone-preview-screen ${preset.width <= 360 ? 'is-compact-phone' : ''}`}
          style={{
            width: `${preset.width}px`,
            height: `${preset.height}px`,
          }}
        >
          <div className="phone-preview-scroll">{children}</div>
        </div>
      </div>
    </div>
  );
}
