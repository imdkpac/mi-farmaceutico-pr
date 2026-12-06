import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import Success from './pages/Success';
import Canceled from './pages/Canceled';
import AcuerdoPage from './pages/AcuerdoPage';
import RouteMeta from './components/RouteMeta';

const CuidoHubPage = lazy(() => import('./pages/care/CuidoHubPage'));
const HospitalesPage = lazy(() => import('./pages/care/HospitalesPage'));
const HogaresPage = lazy(() => import('./pages/care/HogaresPage'));
const EnElHogarPage = lazy(() => import('./pages/care/EnElHogarPage'));
const EnfermeriaPage = lazy(() => import('./pages/care/EnfermeriaPage'));

function RouteFallback() {
  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-8 py-16 font-body text-lg"
      style={{ color: 'var(--muted-ink)' }}
    >
      Cargando...
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <RouteMeta />
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--paper)' }}>
        <Navbar />
        <main className="flex-1">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/cuido" element={<CuidoHubPage />} />
              <Route path="/cuido/hospitales" element={<HospitalesPage />} />
              <Route path="/cuido/hogares" element={<HogaresPage />} />
              <Route path="/cuido/en-el-hogar" element={<EnElHogarPage />} />
              <Route path="/cuido/enfermeria" element={<EnfermeriaPage />} />
              <Route path="/servicios" element={<LandingPage />} />
              <Route path="/acuerdo-de-servicio" element={<AcuerdoPage />} />
              <Route path="/guia" element={<Navigate to="/cuido" replace />} />
              <Route path="/guia/*" element={<Navigate to="/cuido" replace />} />
              <Route path="/aprende" element={<Navigate to="/cuido" replace />} />
              <Route path="/aprende/*" element={<Navigate to="/cuido" replace />} />
              <Route path="/success" element={<Success />} />
              <Route path="/canceled" element={<Canceled />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </LanguageProvider>
  );
}
