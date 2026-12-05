import React from 'react';
import { NavLink } from 'react-router-dom';
import { Phone, Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const navItems = [
  { path: '/', end: true, label: { es: 'Inicio', en: 'Home' } },
  { path: '/cuido', end: false, label: { es: 'Cuido', en: 'Care in PR' } },
  { path: '/servicios', end: true, label: { es: 'Servicios', en: 'Services' } },
];

function LogoMark({ className }) {
  return (
    <img
      src="/logo.png"
      alt=""
      className={className}
      style={{ objectFit: 'cover', borderRadius: '50%' }}
      width={44}
      height={44}
    />
  );
}

export default function Navbar() {
  const { lang, toggleLang } = useLanguage();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const t = (obj) => obj[lang];

  return (
    <header
      className="sticky top-0 z-50 border-b-2"
      style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--sand)' }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <div className="flex items-center justify-between h-20 gap-2 sm:gap-3">
          {/* Brand */}
          <NavLink
            to="/"
            end
            className="flex items-center gap-2 sm:gap-3 min-w-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6] rounded-full"
          >
            <LogoMark className="w-9 h-9 sm:w-11 sm:h-11 shrink-0" />
            <span className="font-display text-[15px] sm:text-2xl font-semibold text-[#0F2E30] tracking-tight leading-tight whitespace-nowrap">
              Mi Farmacéutico<span style={{ color: 'var(--flamboyan-ink)' }}> en PR</span>
            </span>
          </NavLink>

          {/* Desktop Nav */}
          <nav aria-label={lang === 'es' ? 'Navegación principal' : 'Main navigation'} className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                className={({ isActive }) =>
                  `min-h-[44px] inline-flex items-center px-5 py-2 rounded-full font-body font-medium text-base transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6] ${
                    isActive
                      ? 'bg-[#0F2E30] text-[#F4EFE6]'
                      : 'text-[#0F2E30] hover:bg-[#E2D6BF]'
                  }`
                }
              >
                {t(item.label)}
              </NavLink>
            ))}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="tel:7876676560"
              className="hidden md:inline-flex items-center gap-2 min-h-[44px] px-2 font-body font-semibold text-base rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
              style={{ color: 'var(--pine)' }}
            >
              <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              <span className="hidden xl:inline tabular-nums">(787) 667-6560</span>
            </a>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[48px] px-4 rounded-full font-body font-semibold text-sm transition border-2 border-[#0F2E30] text-[#0F2E30] hover:bg-[#0F2E30] hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6]"
              aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a español'}
              title={lang === 'es' ? 'Switch to English' : 'Cambiar a español'}
            >
              {lang === 'es' ? 'EN' : 'ES'}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
              aria-label={mobileOpen ? (lang === 'es' ? 'Cerrar menú' : 'Close menu') : (lang === 'es' ? 'Abrir menú' : 'Open menu')}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-6 h-6" strokeWidth={2.25} aria-hidden="true" /> : <Menu className="w-6 h-6" strokeWidth={2.25} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <nav
          aria-label={lang === 'es' ? 'Navegación móvil' : 'Mobile navigation'}
          className="lg:hidden border-t-2"
          style={{ backgroundColor: 'var(--paper)', borderColor: 'var(--sand)' }}
        >
          <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] inline-flex items-center px-5 py-2.5 rounded-full font-body font-medium text-base transition ${
                    isActive
                      ? 'bg-[#0F2E30] text-[#F4EFE6]'
                      : 'text-[#0F2E30] hover:bg-[#E2D6BF]'
                  }`
                }
              >
                {t(item.label)}
              </NavLink>
            ))}
            <a
              href="tel:7876676560"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-body font-semibold text-base tabular-nums"
              style={{ color: 'var(--flamboyan-ink)' }}
            >
              <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              (787) 667-6560
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
