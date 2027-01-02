import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarBlank, CaretRight } from '@phosphor-icons/react';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import { CoverageModelCards } from '../../components/care/EditorialCharts';
import hospitalsData from '../../data/care/hospitals.json';
import nursingHomesData from '../../data/care/nursing-homes.json';
import homeCareData from '../../data/care/home-care-support.json';
import homeHealthData from '../../data/care/home-health.json';
import costsData from '../../data/care/costs.json';
import { PR_REGIONS, formatUsd, formatIsoDate } from '../../utils/careFormat';

const CALENDLY_URL = 'https://calendly.com/mifarmaceuticoenpr';

export default function CuidoHubPage() {
  const { lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const region = searchParams.get('region') || '';

  const handleRegionChange = (nextRegion) => {
    const next = new URLSearchParams(searchParams);
    if (nextRegion) next.set('region', nextRegion);
    else next.delete('region');
    setSearchParams(next, { replace: true });
  };

  const qs = region ? `?region=${encodeURIComponent(region)}` : '';
  const activeHospitals = hospitalsData.filter((h) => h.status === 'active').length;
  const closedHospitals = hospitalsData.filter((h) => h.status === 'closed').length;
  const totalResidentialHogares = costsData.hogares_sulme.residential_total_count + nursingHomesData.length;
  const medianHogar = formatUsd(costsData.hogares_sulme.median_monthly);

  const steps = [
    {
      num: '1',
      label: { es: 'Haga su lista de medicamentos', en: 'Build your medication list' },
      href: '/builder',
      external: true,
    },
    {
      num: '2',
      label: { es: 'Vea qué cuidado necesita', en: 'See what care you need' },
      href: '#caminos-cuido',
      external: false,
    },
    {
      num: '3',
      label: { es: 'Hable con el farmacéutico (15 min gratis)', en: 'Talk to the pharmacist (15 min free)' },
      href: '/servicios',
      external: false,
    },
  ];

  const paths = [
    {
      to: `/cuido/hospitales${qs}`,
      title: { es: 'Hospitales', en: 'Hospitals' },
      when: {
        es: 'Emergencias, hospitalizaciones y especialidades confirmadas.',
        en: 'Emergencies, hospital stays, and verified specialties.',
      },
      fact: {
        es: `${activeHospitals} activos y ${closedHospitals} cierres verificados (CMS)`,
        en: `${activeHospitals} active and ${closedHospitals} verified closures (CMS)`,
      },
    },
    {
      to: `/cuido/hogares${qs}`,
      title: { es: 'Hogares y cuidado prolongado', en: 'Nursing homes and care homes' },
      when: {
        es: 'Cuando vivir solo ya no es seguro o se necesita rehabilitación tras un alta.',
        en: 'When living alone is no longer safe or short-term rehab is needed after discharge.',
      },
      fact: {
        es: `Mediana reportada: ${medianHogar}/mes en ${totalResidentialHogares.toLocaleString('en-US')} hogares residenciales licenciados o certificados`,
        en: `Reported median: ${medianHogar}/mo across ${totalResidentialHogares.toLocaleString('en-US')} licensed or certified residential homes`,
      },
    },
    {
      to: `/cuido/en-el-hogar${qs}`,
      title: { es: 'Cuido en el hogar', en: 'Home care (caregivers)' },
      when: {
        es: 'Ayuda diaria en casa con baño, comidas, compañía y tareas del hogar.',
        en: 'Daily non-medical help at home with bathing, meals, and companionship.',
      },
      fact: {
        es: `$${costsData.home_care.care_com_hourly_min}–$${costsData.home_care.care_com_hourly_max}/hr en Care.com (${homeCareData.length} programas municipales ADFAN)`,
        en: `$${costsData.home_care.care_com_hourly_min}–$${costsData.home_care.care_com_hourly_max}/hr listed on Care.com (${homeCareData.length} ADFAN municipal programs)`,
      },
    },
    {
      to: `/cuido/enfermeria${qs}`,
      title: { es: 'Enfermería en el hogar', en: 'Home nursing (home health)' },
      when: {
        es: 'Enfermería clínica y terapias en casa con orden médica para pacientes encamados o en recuperación.',
        en: 'Skilled nursing and therapy at home with a doctor order for homebound patients.',
      },
      fact: {
        es: `Medicare Original: $0 si cualifica; Advantage o Plan Vital según su plan (${homeHealthData.length} agencias CMS)`,
        en: `Original Medicare: $0 if eligible; Advantage or Plan Vital per plan (${homeHealthData.length} CMS agencies)`,
      },
    },
  ];

  const pharmacistPaths = [
    {
      label: { es: 'Configuración inicial', en: 'Initial setup' },
      desc: {
        es: 'Consulta o visita para ordenar medicamentos y pastillero.',
        en: 'Consult or visit to organize medications and pillbox.',
      },
    },
    {
      label: { es: 'Seguimiento remoto', en: 'Remote follow-up' },
      desc: {
        es: 'Revisión mensual con la farmacia e informe para la familia.',
        en: 'Monthly review with the pharmacy and family report.',
      },
    },
    {
      label: { es: 'Coordinación continua', en: 'Ongoing coordination' },
      desc: {
        es: 'Trabajo directo con médicos, cuidadores y enfermería.',
        en: 'Direct coordination with prescribers, caregivers, and nursing.',
      },
    },
  ];

  return (
    <CareLayout showSubNav={false}>
      <header className="max-w-[68ch] space-y-2.5">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es'
            ? '¿Qué necesita su ser querido ahora?'
            : 'What does your loved one need right now?'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Directorios verificados en Puerto Rico con fuentes oficiales y costos documentados.'
            : 'Verified directories in Puerto Rico with official sources and documented costs.'}
        </p>
      </header>

      {/* 3-step path diagram: plain numbered steps at 18px with clear spacing and arrows, no icons in tiles */}
      <nav
        aria-label={lang === 'es' ? 'Pasos para organizar el cuido' : 'Steps to organize care'}
        className="mt-6 p-5 sm:p-6 rounded-[28px]"
        style={{ backgroundColor: 'var(--sand)' }}
      >
        <ol className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-5 font-body text-lg leading-snug text-[#0F2E30]">
          {steps.map((step, idx) => {
            const inner = (
              <span className="inline-flex items-baseline gap-2.5 font-medium hover:underline underline-offset-4">
                <span className="font-display text-2xl font-medium text-[#0F2E30] tabular-nums shrink-0">
                  {step.num}.
                </span>
                <span>{step.label[lang]}</span>
              </span>
            );
            return (
              <React.Fragment key={step.num}>
                <li className="flex-1 min-w-0">
                  {step.external || step.href.startsWith('#') ? (
                    <a href={step.href} className="min-h-[44px] inline-flex items-center">
                      {inner}
                    </a>
                  ) : (
                    <Link to={step.href} className="min-h-[44px] inline-flex items-center">
                      {inner}
                    </Link>
                  )}
                </li>
                {idx < steps.length - 1 && (
                  <li aria-hidden="true" className="hidden md:flex items-center shrink-0 text-xl font-medium" style={{ color: 'var(--muted-ink)' }}>
                    →
                  </li>
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </nav>

      {/* Optional region pre-filter synced with URL ?region= */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 pb-5 border-b" style={{ borderColor: 'var(--sand)' }}>
        <label htmlFor="hub-region" className="font-body text-base font-medium text-[#0F2E30] shrink-0">
          {lang === 'es' ? '¿En qué región está su familiar?' : 'Which region is your family member in?'}
        </label>
        <select
          id="hub-region"
          value={region}
          onChange={(e) => handleRegionChange(e.target.value)}
          className="min-h-[44px] w-full sm:w-64 px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border border-[#0F2E30]/35 focus:outline-none focus:border-[#0F2E30]"
          style={{ backgroundColor: 'var(--paper)' }}
        >
          <option value="">{lang === 'es' ? 'Todo Puerto Rico' : 'All of Puerto Rico'}</option>
          {PR_REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Four care paths: clean editorial index rows */}
      <nav id="caminos-cuido" aria-label={lang === 'es' ? 'Opciones de cuido' : 'Care options'}>
        {paths.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group flex items-center justify-between gap-4 py-6 border-b transition-colors hover:bg-[#E2D6BF]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30]"
            style={{ borderColor: 'var(--sand)' }}
          >
            <div className="space-y-1.5 min-w-0">
              <h2 className="font-display text-2xl font-medium text-[#0F2E30] group-hover:underline underline-offset-4">
                {item.title[lang]}
              </h2>
              <p className="font-body text-lg leading-snug max-w-[62ch]" style={{ color: 'var(--muted-ink)' }}>
                {item.when[lang]}
              </p>
              <p className="font-body text-base font-medium text-[#0F2E30]">
                {item.fact[lang]}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 shrink-0 font-body text-base font-medium text-[#0F2E30]">
              <span className="hidden sm:inline">{lang === 'es' ? 'Ver' : 'Open'}</span>
              <CaretRight
                size={20}
                weight="regular"
                className="transition-transform motion-reduce:transition-none group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </Link>
        ))}
      </nav>

      {/* Three distinct side-by-side coverage-model cards */}
      <CoverageModelCards costsData={costsData} region={region} />

      <CareDetailsExpander
        summary={{ es: 'Ver detalles y fuentes', en: 'View details and sources' }}
        notes={[
          {
            es: `Última verificación de fuentes oficiales: ${formatIsoDate(costsData.verified_on, 'es')}. Los listados se actualizan mensualmente a partir de registros públicos y pasan por revisión antes de publicarse.`,
            en: `Last official source verification: ${formatIsoDate(costsData.verified_on, 'en')}. Directories refresh monthly from public registries and are reviewed before publication.`,
          },
          {
            es: 'No incluimos cifras sin fuente ni estimados nacionales de EE. UU. presentados como datos de Puerto Rico. Cuando no existe un precio oficial publicado, lo indicamos con claridad.',
            en: 'We do not include unsourced ranges or U.S. national estimates presented as Puerto Rico figures. Where no official rate is published, we say so plainly.',
          },
        ]}
        sources={[
          { label: { es: 'CMS Care Compare (hospitales, hogares certificados y salud en el hogar)', en: 'CMS Care Compare (hospitals, certified nursing homes, and home health)' }, url: 'https://data.cms.gov/provider-data/' },
          { label: { es: 'Departamento de la Familia de PR (SULME, Mapa Público)', en: 'PR Department of the Family (SULME Public Map)' }, url: 'https://sulme.familia.pr.gov/mapaPublico' },
          { label: { es: 'ADFAN: Registro de Cuidadores Informales (Servicios de Apoyo)', en: 'ADFAN: Informal Caregivers Registry (Support Services)' }, url: 'https://cuidadoresinformales.familia.pr.gov/servicios' },
          { label: { es: 'U.S. Bureau of Labor Statistics (OEWS Puerto Rico, mayo 2025)', en: 'U.S. Bureau of Labor Statistics (OEWS Puerto Rico, May 2025)' }, url: 'https://www.bls.gov/oes/' },
        ]}
      />

      {/* Quiet pharmacist handoff strip (bottom of /cuido) */}
      <aside
        aria-labelledby="pharmacist-handoff-heading"
        className="mt-12 p-6 sm:p-8 rounded-[28px] space-y-6"
        style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
      >
        <div className="space-y-2 max-w-[68ch]">
          <h2 id="pharmacist-handoff-heading" className="font-display text-2xl sm:text-3xl font-medium leading-tight text-[#0F2E30]">
            {lang === 'es'
              ? 'Dónde encaja un farmacéutico independiente'
              : 'Where an independent pharmacist fits'}
          </h2>
          <p className="font-body text-lg leading-relaxed text-[#0F2E30]">
            {lang === 'es'
              ? 'Su familia no tiene que pagar la nómina ni el margen de una agencia para poner orden en los medicamentos en casa. Un farmacéutico clínico independiente cubre esa pieza junto a cualquier cuidado que elija.'
              : 'Your family does not have to pay an agency’s payroll overhead to bring clinical order to medications at home. An independent clinical pharmacist covers that piece alongside whichever care option you choose.'}
          </p>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-b border-[#0F2E30]/15 py-5">
          {pharmacistPaths.map((p) => (
            <li key={p.label.es}>
              <Link
                to="/servicios#services"
                className="group block space-y-1 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] rounded-2xl p-1 -m-1"
              >
                <span className="inline-flex items-center gap-1 font-body text-lg font-semibold text-[#0F2E30] group-hover:underline underline-offset-4">
                  <span>{p.label[lang]}</span>
                  <CaretRight size={18} weight="regular" aria-hidden="true" />
                </span>
                <p className="font-body text-base leading-snug" style={{ color: 'var(--muted-ink)' }}>
                  {p.desc[lang]}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => window.open(CALENDLY_URL, '_blank', 'noopener,noreferrer')}
            className="btn-capsule btn-capsule-pine min-h-[44px] text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E2D6BF]"
          >
            <CalendarBlank size={20} weight="regular" className="shrink-0" aria-hidden="true" />
            <span>
              {lang === 'es' ? 'Agendar consulta gratuita (15 min)' : 'Book free 15-minute consult'}
            </span>
          </button>
          <Link
            to="/servicios"
            className="btn-capsule btn-capsule-outline min-h-[44px] text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2E30] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E2D6BF]"
          >
            {lang === 'es' ? 'Ver servicios farmacéuticos' : 'View pharmacy services'}
          </Link>
        </div>
      </aside>
    </CareLayout>
  );
}
