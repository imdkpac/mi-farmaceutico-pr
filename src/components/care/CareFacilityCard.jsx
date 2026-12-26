import React, { useState } from 'react';
import { CaretDown, MapPin, Phone } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

export const CARE_CHIP_STYLES = {
  solid: { backgroundColor: '#0F2E30', color: '#F4EFE6', border: '1px solid #0F2E30' },
  sand: { backgroundColor: '#E2D6BF', color: '#0F2E30', border: '1px solid #E2D6BF' },
  outline: { backgroundColor: '#F4EFE6', color: '#0F2E30', border: '1px solid #0F2E30' },
  alert: { backgroundColor: '#B5381A', color: '#FFFFFF', border: '1px solid #B5381A' },
};

/**
 * Clean editorial facility card in the pine-and-paper palette:
 * - Paper (#F4EFE6) surface, 1px sand (#E2D6BF) border, 28px radius, no shadows or gradients
 * - Equal height across grid rows (h-full flex flex-col)
 * - Shows: Fraunces name, town, up to 3 Palette A chips (16px), one short sourced line (16px),
 *   one-tap Llamar + Mapa buttons (official address only), and Detalles toggle
 * - All tap targets >= 44px
 */
export default function CareFacilityCard({
  name,
  municipio,
  badges = [], // up to 3 items: [{ label, variant: 'solid' | 'sand' | 'outline' | 'alert' }]
  extraBadgeCount = 0,
  summary,
  summaryTone = 'default', // 'default' | 'alert'
  phone,
  phoneHref,
  mapUrl,
  children,
}) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);

  const visibleBadges = badges.slice(0, 3);

  return (
    <article
      className="h-full flex flex-col p-5 sm:p-6 rounded-[28px]"
      style={{
        backgroundColor: 'var(--paper)',
        border: '1px solid var(--sand)',
      }}
    >
      {/* Top: Fraunces name + town */}
      <div className="space-y-1">
        <h3 className="font-display text-[20px] font-medium leading-snug text-[#0F2E30]">
          {name}
        </h3>
        <p className="font-body text-base leading-snug" style={{ color: 'var(--muted-ink)' }}>
          {municipio}
        </p>
      </div>

      {/* Up to 3 high-contrast 16px chips */}
      {visibleBadges.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {visibleBadges.map((b, idx) => (
            <span
              key={`${b.label}-${idx}`}
              className="inline-flex items-center px-3 py-0.5 rounded-full font-body text-base font-medium leading-snug"
              style={CARE_CHIP_STYLES[b.variant] || CARE_CHIP_STYLES.sand}
            >
              {b.label}
            </span>
          ))}
        </div>
      )}

      {/* One short sourced line (max ~8 words, <= 2 lines) */}
      {summary && (
        <p
          className={`mt-3 mb-4 font-body text-base leading-snug ${summaryTone === 'alert' ? 'font-semibold' : ''}`}
          style={{ color: summaryTone === 'alert' ? '#B5381A' : 'var(--muted-ink)' }}
        >
          {summary}
        </p>
      )}

      {/* Bottom pinned action bar (equal height & baseline alignment across row) */}
      <div
        className="mt-auto pt-4 border-t flex flex-wrap items-center gap-2"
        style={{ borderColor: 'var(--sand)' }}
      >
        {phone && phoneHref && (
          <a
            href={phoneHref}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-body text-base font-semibold tabular-nums border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
          >
            <Phone size={18} weight="regular" className="shrink-0" aria-hidden="true" />
            <span>{phone}</span>
          </a>
        )}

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
          className="min-h-[44px] ml-auto inline-flex items-center gap-1 px-3 py-2 rounded-full font-body text-base font-medium text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
        >
          <span>
            {open
              ? (lang === 'es' ? 'Cerrar' : 'Close')
              : (lang === 'es' ? 'Detalles' : 'Details')}
          </span>
          <CaretDown
            size={18}
            weight="regular"
            className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Expandable details panel (CCN, full address, +N extra specialties, sources, dates) */}
      {open && (
        <div
          className="mt-3 p-4 rounded-2xl font-body text-base leading-relaxed space-y-2"
          style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
        >
          {extraBadgeCount > 0 && (
            <p className="font-semibold text-[#0F2E30]">
              {lang === 'es'
                ? `+${extraBadgeCount} servicio verificado adicional listado abajo:`
                : `+${extraBadgeCount} additional verified service listed below:`}
            </p>
          )}
          {children}
        </div>
      )}
    </article>
  );
}
