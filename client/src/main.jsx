import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { SiteContentProvider } from './usecontext/SiteContentContext.jsx';
import { TestCartProvider } from './usecontext/TestCartContext.jsx';
import { I18nProvider } from './i18n/index.js';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ToastContainer from './components/Toast.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <I18nProvider>
          <SiteContentProvider>
            <TestCartProvider>
              <App />
              <ToastContainer />
            </TestCartProvider>
          </SiteContentProvider>
        </I18nProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
