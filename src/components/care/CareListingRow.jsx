import React, { useState } from 'react';
import { CaretDown, MapPin, Phone } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import { CARE_CHIP_STYLES } from './CareFacilityCard';

/**
 * Scannable directory row:
 *   1. Name + Municipio
 *   2. Up to 3 high-signal Palette A chips (16px)
 *   3. Optional concise key fact
 *   4. One-tap Llamar + Mapa buttons (never shown for redacted_privacy records) + Detalles toggle
 * Full metadata, addresses, license/CCN, and sources live in the expandable panel.
 */
export default function CareListingRow({
  name,
  municipio,
  chips = [], // up to 3 items: [{ label, variant: 'solid' | 'sand' | 'outline' | 'alert' }]
  keyFact,
  keyFactTone = 'default', // 'default' | 'alert' | 'accent'
  phone,
  phoneHref,
  mapUrl = null,
  children,
}) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);

  const visibleChips = chips.slice(0, 3);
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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        {/* Left: Name, Municipio, up to 3 Chips, optional short fact */}
        <div className="min-w-0 flex-1 space-y-2">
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

          {visibleChips.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {visibleChips.map((chip, idx) => (
                <span
                  key={`${chip.label}-${idx}`}
                  className="inline-flex items-center px-3 py-0.5 rounded-full font-body text-base font-medium leading-snug"
                  style={CARE_CHIP_STYLES[chip.variant] || CARE_CHIP_STYLES.sand}
                >
                  {chip.label}
                </span>
              ))}
            </div>
          )}

          {keyFact && (
            <p
              className={`font-body text-base leading-snug ${keyFactTone === 'alert' || keyFactTone === 'accent' ? 'font-semibold' : ''}`}
              style={{ color: factColor }}
            >
              {keyFact}
            </p>
          )}
        </div>

        {/* Right: Phone + Mapa + Expandable details toggle (all >= 44px tap targets) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 md:pt-0">
          {phone && phoneHref ? (
            <a
              href={phoneHref}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-semibold tabular-nums border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
            >
              <Phone size={18} weight="regular" className="shrink-0" aria-hidden="true" />
              <span>{phone}</span>
            </a>
          ) : phone ? (
            <span className="min-h-[44px] inline-flex items-center px-2 font-body text-base" style={{ color: 'var(--muted-ink)' }}>
              {phone}
            </span>
          ) : null}

          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              aria-label={lang === 'es' ? `Ver ${name} en el mapa` : `View ${name} on map`}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-medium border border-[#0F2E30]/25 text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
            >
              <MapPin size={18} weight="regular" className="shrink-0" aria-hidden="true" />
              <span>{lang === 'es' ? 'Mapa' : 'Map'}</span>
            </a>
          )}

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
