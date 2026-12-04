import React, { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import fluData from '../data/flu-pr.json';
import { buildView, shortDate } from './influenza/fluView';
import AdmissionsChart from './influenza/AdmissionsChart';
import VaccinationChart from './influenza/VaccinationChart';
import './influenza.css';

const CALENDLY_URL = 'https://calendly.com/mifarmaceuticoenpr';

function openCalendly() {
  window.open(CALENDLY_URL, '_blank', 'noopener,noreferrer');
}

function DataTable({ caption, headers, rows }) {
  return (
    <table className="flu-table">
      <caption className="flu-sr">{caption}</caption>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">{header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            {row.cells.map((cell, index) => (
              index === 0
                ? <th key={headers[index]} scope="row">{cell}</th>
                : <td key={headers[index]} className="flu-num">{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function InfluenzaPage() {
  const { lang } = useLanguage();
  const view = useMemo(() => buildView(lang, fluData), [lang]);
  const [index, setIndex] = useState(view.peakIndex);
  const safeIndex = Math.min(Math.max(index, 0), Math.max(view.weeks.length - 1, 0));
  const week = view.weeks[safeIndex];
  const readout = view.describe(week);
  const { copy } = view;

  function step(delta) {
    setIndex((current) => {
      const next = current + delta;
      if (next < 0 || next >= view.weeks.length) return current;
      return next;
    });
  }

  function onWeekKey(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setIndex(view.weeks.length - 1);
    }
  }

  if (!view.weeks.length) {
    return (
      <article className="flu-guide" lang={lang}>
        <div className="flu-wide">
          <div className="flu-col">
            <h1>{copy.h1}</h1>
            <p>{copy.empty}</p>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flu-guide" lang={lang}>
      <div className="flu-wide">
        <header className="flu-hero">
          <div className="flu-col">
            <h1>{copy.h1}</h1>
            <p className="flu-lede">{copy.lede}</p>
          </div>
          <div className="flu-glance">
            {view.glance.map((item) => (
              <p key={item.key} className="flu-stat">
                <span className={item.peak ? 'flu-stat-num is-peak' : 'flu-stat-num'}>{item.value}</span>
                <span className="flu-stat-label">{item.label}</span>
                <span className="flu-stat-note">{item.note}</span>
              </p>
            ))}
          </div>
        </header>

        <section className="flu-section" aria-labelledby="flu-admissions-title">
          <div className="flu-col">
            <h2 id="flu-admissions-title">{copy.admissionsTitle}</h2>
            <p>{copy.admissionsLede}</p>
          </div>
          <figure className="flu-figure">
            <p className="flu-axis-title">{copy.admissionsAxis}</p>
            <AdmissionsChart
              rows={view.chartRows}
              selectedWeek={week?.weekEnding}
              onSelect={setIndex}
              peak={view.peak}
              peakLines={view.peakLines}
              rise={view.rise}
              riseText={view.riseText}
              formatTick={(iso) => shortDate(iso, lang)}
            />
          </figure>
          <div className="flu-col">
            {readout && (
              <div className="flu-readout" aria-live="polite">
                {readout.flag ? <p className="flu-flag">{readout.flag}</p> : null}
                <p className="flu-readout-date">{readout.date}</p>
                <p className="flu-readout-value">{readout.value}</p>
                <p className="flu-readout-meta">{readout.meta}</p>
              </div>
            )}
            <div className="flu-weeknav">
              <button
                type="button"
                className="flu-btn flu-btn-quiet"
                onClick={() => step(-1)}
                onKeyDown={onWeekKey}
                disabled={safeIndex <= 0}
              >
                {copy.prev}
              </button>
              <button
                type="button"
                className="flu-btn flu-btn-quiet"
                onClick={() => step(1)}
                onKeyDown={onWeekKey}
                disabled={safeIndex >= view.weeks.length - 1}
              >
                {copy.next}
              </button>
            </div>
            <p className="flu-note">{copy.admissionsNote}</p>
            <p className="flu-source">{copy.admissionsSource}</p>
          </div>
          <details className="flu-details flu-col">
            <summary>{copy.tableSummary}</summary>
            <div className="flu-details-body">
              <DataTable caption={copy.tableCaption} headers={copy.headers} rows={view.tableRows} />
            </div>
          </details>
        </section>

        <section className="flu-section" aria-labelledby="flu-vax-title">
          <div className="flu-col">
            <h2 id="flu-vax-title">{copy.vaxTitle}</h2>
            <p>{copy.vaxLede}</p>
          </div>
          <figure className="flu-figure">
            <p className="flu-axis-title">{copy.vaxAxis}</p>
            <VaccinationChart rows={view.vaxChart} />
          </figure>
          <div className="flu-col">
            <p className="flu-note">{copy.vaxLegend}</p>
            <p className="flu-source">{copy.vaxSource}</p>
          </div>
          <details className="flu-details flu-col">
            <summary>{copy.vaxSummary}</summary>
            <div className="flu-details-body">
              {view.vaxNotes.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <DataTable caption={copy.vaxCaption} headers={copy.vaxHeaders} rows={view.vaxTableRows} />
            </div>
          </details>
        </section>

        <section className="flu-section flu-col" aria-labelledby="flu-family-title">
          <h2 id="flu-family-title">{copy.familyTitle}</h2>
          <p>{copy.familyIntro}</p>
          <p>{copy.familyP1}</p>
          <p>{copy.familyP2}</p>
          <p>
            <a href={view.guidanceUrl} target="_blank" rel="noopener noreferrer">{copy.familyLink}</a>
          </p>
          <aside className="flu-pharmacist" aria-labelledby="flu-pharmacist-title">
            <h2 id="flu-pharmacist-title">{copy.pharmacistTitle}</h2>
            <p className="flu-todo">{copy.pharmacistTodo}</p>
            <p>{copy.pharmacistCaveat}</p>
          </aside>
        </section>

        <section className="flu-section flu-col" aria-labelledby="flu-close-title">
          <h2 id="flu-close-title">{copy.closeTitle}</h2>
          <p>{copy.closeLede}</p>
          <div className="flu-actions">
            <a className="flu-btn" href="/builder">{copy.listLabel}</a>
            <button type="button" className="flu-btn" onClick={openCalendly}>{copy.consultLabel}</button>
          </div>
        </section>

        <footer className="flu-foot flu-col">
          <p className="flu-source-line">{copy.footerLine}</p>
          <details className="flu-details">
            <summary>{copy.footerSummary}</summary>
            <div className="flu-details-body">
              {view.detailParas.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <ul>
                {view.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          </details>
          <p className="flu-disclaimer">{copy.disclaimer}</p>
        </footer>
      </div>
    </article>
  );
}
