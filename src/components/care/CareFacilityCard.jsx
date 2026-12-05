import React, { useState } from 'react';
import { CaretDown, Phone } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

const BADGE_STYLES = {
  solid: { backgroundColor: '#0F2E30', color: '#F4EFE6', border: '1px solid #0F2E30' },
  sand: { backgroundColor: '#E2D6BF', color: '#0F2E30', border: '1px solid #E2D6BF' },
  outline: { backgroundColor: '#F4EFE6', color: '#0F2E30', border: '1px solid #0F2E30' },
  alert: { backgroundColor: '#B5381A', color: '#FFFFFF', border: '1px solid #B5381A' },
};

/**
 * Clean editorial facility card in the pine-and-paper palette:
 * - Paper (#F4EFE6) surface, 1px sand (#E2D6BF) border, 8px radius, no shadows or gradients
 * - Equal height across grid rows (h-full flex flex-col)
 * - Shows only: Fraunces name, town, up to 2 badges (16px), one short sourced line (16px),
 *   tap-to-call phone button, "Ver en el mapa" (official address only), and "Detalles" toggle
 * - All tap targets >= 44px
 */
export default function CareFacilityCard({
  name,
  municipio,
  badges = [], // max 2 items: [{ label, variant: 'solid' | 'sand' | 'outline' | 'alert' }]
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

  const visibleBadges = badges.slice(0, 2);

  return (
    <article
      className="h-full flex flex-col p-4 sm:p-5 rounded-lg"
      style={{
        backgroundColor: 'var(--paper)',
        border: '1px solid var(--sand)',
      }}
    >
      {/* Top: Fraunces name + town */}
      <div className="space-y-1">
        <h3 className="font-display text-[1.25rem] font-medium leading-snug text-[#0F2E30]">
          {name}
        </h3>
        <p className="font-body text-[16px] leading-snug" style={{ color: 'var(--muted-ink)' }}>
          {municipio}
        </p>
      </div>

      {/* Up to 2 high-contrast 16px badges */}
      {visibleBadges.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {visibleBadges.map((b, idx) => (
            <span
              key={`${b.label}-${idx}`}
              className="inline-flex items-center px-2.5 py-0.5 rounded font-body text-[16px] font-medium leading-snug"
              style={BADGE_STYLES[b.variant] || BADGE_STYLES.sand}
            >
              {b.label}
            </span>
          ))}
        </div>
      )}

      {/* One short sourced line (max ~8 words, <= 2 lines) */}
      {summary && (
        <p
          className={`mt-3 mb-4 font-body text-[16px] leading-snug ${summaryTone === 'alert' ? 'font-semibold' : ''}`}
          style={{ color: summaryTone === 'alert' ? '#B5381A' : 'var(--muted-ink)' }}
        >
          {summary}
        </p>
      )}

      {/* Bottom pinned action bar (equal height & baseline alignment across row) */}
      <div
        className="mt-auto pt-3 border-t flex flex-wrap items-center gap-x-3 gap-y-2"
        style={{ borderColor: 'var(--sand)' }}
      >
        {phone && phoneHref && (
          <a
            href={phoneHref}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-body text-[16px] font-semibold tabular-nums border border-[#0F2E30]/35 text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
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
            className="min-h-[44px] inline-flex items-center px-1.5 font-body text-[16px] font-medium underline underline-offset-4 text-[#0F2E30] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded"
          >
            {lang === 'es' ? 'Ver en el mapa' : 'View on map'}
          </a>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="min-h-[44px] ml-auto inline-flex items-center gap-1 px-2.5 py-2 rounded-lg font-body text-[16px] font-medium text-[#0F2E30] hover:bg-[#E2D6BF] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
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
          className="mt-3 p-3.5 rounded-lg font-body text-[16px] leading-relaxed space-y-2"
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
