import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarBlank } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

const CALENDLY_URL = 'https://calendly.com/mifarmaceuticoenpr';

/**
 * One short, honest line about coordination complexity, linking to Servicios
 * and Calendly directly (matching /servicios behavior). Never advertises
 * unapproved caregiving, companion, or transport services.
 */
export default function CareCoordinationLine({ text }) {
  const { lang } = useLanguage();

  const openCalendly = () => {
    window.open(CALENDLY_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside
      className="mt-12 pt-8 border-t-2"
      style={{ borderColor: 'var(--sand)' }}
    >
      <p className="font-body text-lg leading-relaxed max-w-[68ch]" style={{ color: 'var(--pine)' }}>
        {text[lang]}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={openCalendly}
          className="btn-capsule btn-capsule-pine min-h-[44px] text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6]"
        >
          <CalendarBlank size={20} weight="regular" className="shrink-0" aria-hidden="true" />
          <span>
            {lang === 'es' ? 'Agendar consulta gratuita (15 min)' : 'Book free 15-minute consult'}
          </span>
        </button>
        <Link
          to="/servicios"
          className="btn-capsule btn-capsule-outline min-h-[44px] text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6]"
        >
          {lang === 'es' ? 'Ver servicios farmacéuticos' : 'View pharmacy services'}
        </Link>
      </div>
    </aside>
  );
}
