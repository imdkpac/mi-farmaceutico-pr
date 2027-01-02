import React, { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Single "Ver detalles" expander per caregiving area holding methodology,
 * caveats, non-endorsement notice, and official source links.
 */
export default function CareDetailsExpander({ summary, notes, sources }) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-10 pt-6 border-t" style={{ borderColor: 'var(--sand)' }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="min-h-[44px] inline-flex items-center gap-2 px-3 -ml-3 font-body text-base font-semibold text-[#0F2E30] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-full"
      >
        <span>
          {open
            ? (lang === 'es' ? 'Ocultar detalles, fuentes y notas' : 'Hide details, sources, and notes')
            : (summary?.[lang] || (lang === 'es' ? 'Ver detalles, fuentes y notas' : 'View details, sources, and notes'))}
        </span>
        <CaretDown
          size={18}
          weight="regular"
          className={`transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          className="mt-4 p-5 sm:p-6 rounded-[28px] space-y-4 font-body text-base leading-relaxed"
          style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
        >
          {notes && notes.length > 0 && (
            <ul className="space-y-2.5 list-disc pl-5 max-w-[68ch]">
              {notes.map((n, i) => (
                <li key={i}>{n[lang]}</li>
              ))}
            </ul>
          )}

          {sources && sources.length > 0 && (
            <div className="pt-2 border-t border-[#0F2E30]/15">
              <p className="font-semibold mb-2">
                {lang === 'es' ? 'Fuentes oficiales:' : 'Official sources:'}
              </p>
              <ul className="space-y-1.5">
                {sources.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-4 hover:opacity-80 break-words"
                    >
                      {s.label[lang]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-base pt-2 border-t border-[#0F2E30]/15" style={{ color: 'var(--muted-ink)' }}>
            {lang === 'es'
              ? 'Información pública para orientación familiar. No constituye consejo médico o legal, ni endoso o recomendación de ninguna institución.'
              : 'Public information for family orientation. Not medical or legal advice, and not an endorsement or recommendation of any facility.'}
          </p>
        </div>
      )}
    </section>
  );
}
