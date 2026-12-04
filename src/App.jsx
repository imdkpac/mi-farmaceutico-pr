import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LandingPage from './pages/LandingPage';
import GuiaPage from './pages/GuiaPage';
import AprendePage from './pages/AprendePage';
import Success from './pages/Success';
import Canceled from './pages/Canceled';
import AcuerdoPage from './pages/AcuerdoPage';
import RouteMeta from './components/RouteMeta';

const InfluenzaPage = React.lazy(() => import('./pages/InfluenzaPage'));

export default function App() {
  return (
    <LanguageProvider>
      <RouteMeta />
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--paper)' }}>
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/servicios" element={<LandingPage />} />
            <Route path="/acuerdo-de-servicio" element={<AcuerdoPage />} />
            <Route path="/guia" element={<GuiaPage />} />
            <Route path="/aprende" element={<AprendePage />} />
            <Route
              path="/guias/influenza"
              element={
                <Suspense
                  fallback={(
                    <div
                      style={{
                        background: '#FFFCFB',
                        color: '#3C221C',
                        minHeight: 'calc(100vh - 5rem)',
                        padding: '2.75rem 1.25rem',
                        fontFamily: '"DM Sans", sans-serif',
                      }}
                    >
                      <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0 }}>Gripe en Puerto Rico</h1>
                    </div>
                  )}
                >
                  <InfluenzaPage />
                </Suspense>
              }
            />
            <Route path="/success" element={<Success />} />
            <Route path="/canceled" element={<Canceled />} />
          </Routes>
        </main>
      </div>
    </LanguageProvider>
  );
}
