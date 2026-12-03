import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Tests from './pages/Tests.jsx';
import TestDetail from './pages/TestDetail.jsx';
import LabServices from './pages/LabServices.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import NotFound from './pages/NotFound.jsx';

const Branches = lazy(() => import('./pages/Branches.jsx'));
const Doctors = lazy(() => import('./pages/Doctors.jsx'));
const HomeHealth = lazy(() => import('./pages/HomeHealth.jsx'));
const DigitalServices = lazy(() => import('./pages/DigitalServices.jsx'));
const Privacy = lazy(() => import('./pages/Privacy.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Portal = lazy(() => import('./pages/Portal.jsx'));
const EmployeeClock = lazy(() => import('./pages/EmployeeClock.jsx'));

const PageLoader = () => (
  <div className="flex h-64 items-center justify-center text-sm text-ink/50">
    Loading…
  </div>
);

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:id" element={<TestDetail />} />
          <Route path="lab-services" element={<LabServices />} />
          <Route path="doctors" element={<Doctors />} />
          <Route path="home-health" element={<HomeHealth />} />
          <Route path="digital-services" element={<DigitalServices />} />
          <Route path="about" element={<About />} />
          <Route path="branches" element={<Branches />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<Admin />} />
        <Route path="portal" element={<Portal />} />
        <Route path="employee/clock" element={<EmployeeClock />} />
      </Routes>
    </Suspense>
  );
}
