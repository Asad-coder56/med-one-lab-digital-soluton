import { useCallback } from 'react';
import { api } from '../usecontext/api.js';

/**
 * Hook for tracking analytics events (call clicks, WhatsApp clicks, form submissions, and GA4 events).
 * Fire-and-forget – never blocks the UI.
 */
export function useAnalytics() {
  const trackEvent = useCallback((eventName, params = {}) => {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params);
      }
    } catch { /* non-blocking */ }
  }, []);

  const track = useCallback((event_name, label = '', page_path = window.location.pathname) => {
    try {
      api('/analytics/event', {
        method: 'POST',
        body: JSON.stringify({ event_name, page_path, label }),
      }).catch(() => { /* non-blocking */ });
      trackEvent(event_name, { label, page_path });
    } catch { /* non-blocking */ }
  }, [trackEvent]);

  const trackCall = useCallback((label = '') => track('call_click', label), [track]);
  const trackWhatsApp = useCallback((label = '') => track('whatsapp_click', label), [track]);
  const trackFormSubmit = useCallback((label = '') => track('form_submit', label), [track]);

  return { track, trackEvent, trackCall, trackWhatsApp, trackFormSubmit };
}
