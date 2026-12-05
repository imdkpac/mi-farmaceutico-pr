import React, { useState } from 'react';
import { CaretDown, Phone } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Scannable directory row showing at most 4 items at a glance:
 *   1. Name
 *   2. Municipio
 *   3. One key fact
 *   4. Tap-to-call phone link
 * Everything else (address, license/CCN, specialties, source, verified date)
 * lives in the expandable detail panel below.
 */
export default function CareListingRow({
  name,
  municipio,
  keyFact,
  keyFactTone = 'default', // 'default' | 'alert' | 'accent'
  phone,
  phoneHref,
  children,
}) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);

  const factColor =
    keyFactTone === 'alert'
      ? 'var(--flamboyan-ink)'
      : keyFactTone === 'accent'
        ? 'var(--pine)'
        : 'var(--muted-ink)';

  return (
    <article
      className="border-b py-4 sm:py-5"
      style={{ borderColor: 'var(--sand)' }}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
        {/* Left: Name, Municipio, One Key Fact */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h3 className="font-body text-lg font-semibold leading-snug text-[#0F2E30]">
              {name}
            </h3>
            {municipio && (
              <span className="font-body text-base" style={{ color: 'var(--muted-ink)' }}>
                {municipio}
              </span>
            )}
          </div>
          {keyFact && (
            <p
              className={`font-body text-base leading-snug ${keyFactTone === 'alert' || keyFactTone === 'accent' ? 'font-semibold' : ''}`}
              style={{ color: factColor }}
            >
              {keyFact}
            </p>
          )}
        </div>

        {/* Right: Phone + Expandable details toggle (both >= 44px tap targets) */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0 pt-1 md:pt-0">
          {phone && phoneHref ? (
            <a
              href={phoneHref}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-semibold tabular-nums border border-[#0F2E30]/25 text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
            >
              <Phone size={18} weight="regular" className="shrink-0" aria-hidden="true" />
              <span>{phone}</span>
            </a>
          ) : phone ? (
            <span className="min-h-[44px] inline-flex items-center px-2 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
              {phone}
            </span>
          ) : null}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-medium text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
          >
            <span>{open ? (lang === 'es' ? 'Cerrar' : 'Close') : (lang === 'es' ? 'Detalles' : 'Details')}</span>
            <CaretDown
              size={18}
              weight="regular"
              className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {open && (
        <div
          className="mt-4 p-4 sm:p-5 rounded-2xl font-body text-base leading-relaxed space-y-2.5"
          style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
        >
          {children}
        </div>
      )}
    </article>
  );
}
