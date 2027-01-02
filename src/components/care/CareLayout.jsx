import React from 'react';
import { NavLink, Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

const SUB_TABS = [
  { to: '/cuido/hospitales', label: { es: 'Hospitales', en: 'Hospitals' } },
  { to: '/cuido/hogares', label: { es: 'Hogares', en: 'Care homes' } },
  { to: '/cuido/en-el-hogar', label: { es: 'Cuido en casa', en: 'Home care' } },
  { to: '/cuido/enfermeria', label: { es: 'Enfermería en casa', en: 'Home nursing' } },
];

export default function CareLayout({ showSubNav = true, children }) {
  const { lang } = useLanguage();
  const [searchParams] = useSearchParams();
  const regionParam = searchParams.get('region') || '';
  const regionQs = regionParam ? `?region=${encodeURIComponent(regionParam)}` : '';

  return (
    <div
      className="min-h-[calc(100dvh-5rem)] flex flex-col"
      style={{ backgroundColor: 'var(--paper)', color: 'var(--pine)', '--muted-ink': '#354A46' }}
    >
      {showSubNav && (
        <nav
          aria-label={lang === 'es' ? 'Áreas de cuido' : 'Care areas'}
          className="border-b"
          style={{ borderColor: 'var(--sand)', backgroundColor: 'var(--paper)' }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-2">
            <Link
              to={`/cuido${regionQs}`}
              className="min-h-[44px] inline-flex items-center px-3 font-body text-base font-medium underline underline-offset-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-full"
              style={{ color: 'var(--muted-ink)' }}
            >
              {lang === 'es' ? 'Cuido' : 'Care in PR'}
            </Link>
            <span aria-hidden="true" style={{ color: 'var(--muted-ink)' }}>/</span>
            {SUB_TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={`${tab.to}${regionQs}`}
                className={({ isActive }) =>
                  `min-h-[44px] inline-flex items-center px-4 py-2 rounded-full font-body text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] ${
                    isActive
                      ? 'bg-[#0F2E30] text-[#F4EFE6]'
                      : 'text-[#0F2E30] hover:bg-[#E2D6BF]'
                  }`
                }
              >
                {tab.label[lang]}
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {children}
      </div>

      {/* Slim footer aligned to same edges */}
      <footer
        className="border-t mt-12 px-4 sm:px-6 lg:px-8 py-6"
        style={{ backgroundColor: 'var(--deep-pine)', borderColor: 'var(--pine)' }}
      >
        <div
          className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-base font-body"
          style={{ color: 'var(--light-sage)' }}
        >
          <div className="space-y-1">
            <p>
              {lang === 'es'
                ? 'Este directorio es solo informativo y no constituye recomendación ni endoso.'
                : 'This directory is for information only and is not an endorsement or recommendation.'}
            </p>
            <p className="text-base">
              {lang === 'es'
                ? 'Emergencias: llame al 9-1-1.'
                : 'Emergencies: call 9-1-1.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
            <Link
              to="/acuerdo-de-servicio"
              className="min-h-[44px] inline-flex items-center underline underline-offset-4 hover:text-[#F4EFE6] transition"
            >
              {lang === 'es' ? 'Acuerdo de servicio' : 'Service agreement'}
            </Link>
            <a
              href="tel:7876676560"
              className="min-h-[44px] inline-flex items-center font-semibold text-[#F4EFE6] tabular-nums hover:underline underline-offset-4"
            >
              (787) 667-6560
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
