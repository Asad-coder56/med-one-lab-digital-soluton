/**
 * useOnboarding – tracks whether the user has seen the onboarding tour
 * for a given key (e.g. "visitor", "admin", "portal").
 *
 * First visit  → show = true
 * Any revisit  → show = false (persisted in localStorage)
 */
import { useEffect, useState } from 'react';

const PREFIX = 'medone_onboarded_';

export function useOnboarding(key) {
  const storageKey = PREFIX + key;
  const [show, setShow] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(storageKey);
    if (!seen) setShow(true);
  }, [storageKey]);

  const dismiss = () => {
    localStorage.setItem(storageKey, '1');
    setShow(false);
  };

  /** Force re-show (useful for a "Take the tour" button) */
  const reset = () => {
    localStorage.removeItem(storageKey);
    setShow(true);
  };

  return { show, dismiss, reset };
}
