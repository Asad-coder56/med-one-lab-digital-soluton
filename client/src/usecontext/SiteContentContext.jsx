import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { LAB } from '../config.js';

const defaultServices = [
  ['Complete blood tests', 'Accurate, timely reports'],
  ['Ultrasound', 'With a specialist'],
  ['Operation facilities', 'Safe and well equipped'],
  ['Home sample collection', 'We come to you'],
  ['Home injection service', 'By trained staff'],
  ['Home delivery', 'Reports and medicines'],
].map(([name, description], index) => ({ id: `default-${index}`, name, description }));

const SiteContentContext = createContext(null);

export function SiteContentProvider({ children }) {
  const [lab, setLab] = useState(LAB);
  const [services, setServices] = useState(defaultServices);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const content = await api('/site');
      if (content.settings) setLab({ ...LAB, ...content.settings });
      if (Array.isArray(content.services)) setServices(content.services);
      setError('');
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ lab, services, refresh }), [lab, services, refresh]);

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const context = useContext(SiteContentContext);
  if (!context) throw new Error('useSiteContent must be used within SiteContentProvider');
  return context;
}
