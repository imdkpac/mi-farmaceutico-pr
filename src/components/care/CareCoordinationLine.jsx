import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import CalendlyModal from '../CalendlyModal';

/**
 * One short, honest line about coordination complexity, linking to Servicios
 * and the existing free 15-minute consultation modal. Never advertises
 * unapproved caregiving, companion, or transport services.
 */
export default function CareCoordinationLine({ text }) {
  const { lang } = useLanguage();
  const [calendlyOpen, setCalendlyOpen] = useState(false);

  return (
    <aside
      className="mt-12 pt-8 border-t-2"
      style={{ borderColor: 'var(--sand)' }}
    >
      <p className="font-body text-lg leading-relaxed max-w-[68ch]" style={{ color: 'var(--pine)' }}>
        {text[lang]}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setCalendlyOpen(true)}
          className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 rounded-full font-body font-semibold text-base transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4EFE6]"
          style={{ backgroundColor: 'var(--pine)', color: 'var(--paper)' }}
        >
          {lang === 'es' ? 'Agendar consulta gratuita (15 min)' : 'Book free 15-minute consult'}
        </button>
        <Link
          to="/servicios"
          className="min-h-[44px] inline-flex items-center justify-center px-6 py-2.5 rounded-full font-body font-semibold text-base border-2 border-[#0F2E30] text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
        >
          {lang === 'es' ? 'Ver servicios farmacéuticos' : 'View pharmacy services'}
        </Link>
      </div>

      <CalendlyModal
        isOpen={calendlyOpen}
        onClose={() => setCalendlyOpen(false)}
        title={
          lang === 'es'
            ? 'Consulta gratuita de 15 minutos'
            : 'Free 15-Minute Consultation'
        }
        subtitle={
          lang === 'es'
            ? 'Lunes a viernes 6:00–8:00 a.m. o después de las 5:00 p.m., y fines de semana (hora de Puerto Rico).'
            : 'Weekdays 6:00–8:00 a.m. or after 5:00 p.m., or weekends (Puerto Rico time).'
        }
      />
    </aside>
  );
}
