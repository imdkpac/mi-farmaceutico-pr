import React from 'react';
import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import Logo3DButton from '../components/Logo3DButton';

const translations = {
  es: {
    heading: 'Empiece aquí su lista de medicamentos, gratis y privada',
    tapHint: 'Toque aquí',
    privacy: 'Su información nunca sale de este dispositivo.',
    phonePrompt: '¿Prefiere hablar con un farmacéutico?',
    agreement: 'Acuerdo de servicio',
    emergency: 'Emergencias: 9-1-1',
    license: 'Lic. Farm. PR #006687 · Práctica farmacéutica independiente',
  },
  en: {
    heading: 'Start your free, private medication list here',
    tapHint: 'Tap here',
    privacy: 'Your information never leaves this device.',
    phonePrompt: 'Prefer to speak with a pharmacist?',
    agreement: 'Service agreement',
    emergency: 'Emergencies: 9-1-1',
    license: 'PR Pharm. Lic. #006687 · Independent pharmacy practice',
  },
};

export default function HomePage() {
  const { lang } = useLanguage();
  const t = translations[lang];

  return (
    <div className="flex flex-col min-h-[calc(100dvh-5rem)]" style={{ backgroundColor: 'var(--pine)' }}>
      {/* Single-entry Hero: clickable 3D logo is the only path to /builder */}
      <section className="flex-1 flex items-center justify-center px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-2xl w-full mx-auto text-center flex flex-col items-center">
          <h1 className="font-display text-[1.75rem] sm:text-4xl font-medium text-[#F4EFE6] leading-snug tracking-tight max-w-xl">
            {t.heading}
          </h1>

          <div className="mt-7 mb-4 sm:mt-9 sm:mb-5">
            <Logo3DButton to="/builder" label={t.tapHint} />
          </div>

          <p className="font-body text-base sm:text-lg" style={{ color: 'var(--light-sage)' }}>
            {t.privacy}
          </p>

          <div className="mt-7 sm:mt-9 pt-4 border-t border-[#1E4C4D] w-full max-w-sm">
            <a
              href="tel:7876676560"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 font-body font-medium text-base transition-colors hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6] rounded-full px-3"
              style={{ color: 'var(--light-sage)' }}
            >
              <Phone className="w-4 h-4 shrink-0" strokeWidth={2.25} aria-hidden="true" />
              <span>
                {t.phonePrompt}{' '}
                <strong className="font-semibold text-[#F4EFE6] whitespace-nowrap tabular-nums">
                  (787) 667-6560
                </strong>
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* Slim legal footer */}
      <footer
        className="border-t border-[#1E4C4D] px-4 sm:px-8 py-3.5"
        style={{ backgroundColor: 'var(--deep-pine)' }}
      >
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-sm font-body" style={{ color: 'var(--light-sage)' }}>
          <p className="text-center md:text-left">{t.license}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <Link
              to="/acuerdo-de-servicio"
              className="min-h-[44px] inline-flex items-center whitespace-nowrap underline underline-offset-4 hover:text-[#F4EFE6] transition"
            >
              {t.agreement}
            </Link>
            <a
              href="mailto:portalatin@mifarmaceuticopr.com"
              className="min-h-[44px] inline-flex items-center whitespace-nowrap hover:text-[#F4EFE6] transition"
            >
              portalatin@mifarmaceuticopr.com
            </a>
            <a
              href="tel:911"
              className="min-h-[44px] inline-flex items-center whitespace-nowrap font-semibold text-[#F4EFE6] hover:underline underline-offset-4"
            >
              {t.emergency}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
