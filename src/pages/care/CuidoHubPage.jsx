import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import CareLayout from '../../components/care/CareLayout';
import CareCoordinationLine from '../../components/care/CareCoordinationLine';
import CareDetailsExpander from '../../components/care/CareDetailsExpander';
import hospitalsData from '../../data/care/hospitals.json';
import nursingHomesData from '../../data/care/nursing-homes.json';
import homeCareData from '../../data/care/home-care-support.json';
import homeHealthData from '../../data/care/home-health.json';
import costsData from '../../data/care/costs.json';
import { PR_REGIONS, formatUsd, formatIsoDate } from '../../utils/careFormat';

export default function CuidoHubPage() {
  const { lang } = useLanguage();
  const [region, setRegion] = useState('');

  const qs = region ? `?region=${encodeURIComponent(region)}` : '';
  const activeHospitals = hospitalsData.filter((h) => h.status === 'active').length;
  const closedHospitals = hospitalsData.filter((h) => h.status === 'closed').length;
  const totalResidentialHogares = costsData.hogares_sulme.residential_total_count + nursingHomesData.length;
  const medianHogar = formatUsd(costsData.hogares_sulme.median_monthly);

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
        es: `Tarifa típica reportada: ${medianHogar}/mes · ${totalResidentialHogares.toLocaleString('en-US')} hogares residenciales licenciados o certificados`,
        en: `Typical reported rate: ${medianHogar}/mo · ${totalResidentialHogares.toLocaleString('en-US')} licensed or certified residential homes`,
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
        es: `$${costsData.home_care.care_com_hourly_min}–$${costsData.home_care.care_com_hourly_max}/hr en Care.com · ${homeCareData.length} programas municipales (ADFAN)`,
        en: `$${costsData.home_care.care_com_hourly_min}–$${costsData.home_care.care_com_hourly_max}/hr listed on Care.com · ${homeCareData.length} municipal programs (ADFAN)`,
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
        es: `Medicare Original: $0 si cualifica; Advantage o Plan Vital según su plan · ${homeHealthData.length} agencias (CMS)`,
        en: `Original Medicare: $0 if eligible; Advantage or Plan Vital per plan · ${homeHealthData.length} agencies (CMS)`,
      },
    },
  ];

  return (
    <CareLayout showSubNav={false}>
      <header className="max-w-[68ch] space-y-3">
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-tight text-[#0F2E30]">
          {lang === 'es'
            ? '¿Qué necesita su ser querido ahora?'
            : 'What does your loved one need right now?'}
        </h1>
        <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>
          {lang === 'es'
            ? 'Directorios verificados de hospitales, hogares, ayuda en casa y enfermería en Puerto Rico, con fuentes oficiales y costos documentados.'
            : 'Verified directories of hospitals, care homes, caregivers, and home nursing in Puerto Rico, with official sources and documented costs.'}
        </p>
      </header>

      {/* Optional region pre-filter */}
      <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-3 pb-6 border-b" style={{ borderColor: 'var(--sand)' }}>
        <label htmlFor="hub-region" className="font-body text-base font-medium text-[#0F2E30] shrink-0">
          {lang === 'es' ? '¿En qué región está su familiar?' : 'Which region is your family member in?'}
        </label>
        <select
          id="hub-region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="min-h-[44px] w-full sm:w-64 px-4 py-2 rounded-2xl font-body text-base text-[#0F2E30] border-2 border-[#0F2E30]/25 focus:outline-none focus:border-[#0F2E30]"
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
      <nav aria-label={lang === 'es' ? 'Opciones de cuido' : 'Care options'}>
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
            <ChevronRight
              className="w-6 h-6 shrink-0 text-[#0F2E30] transition-transform motion-reduce:transition-none group-hover:translate-x-1"
              strokeWidth={2.25}
              aria-hidden="true"
            />
          </Link>
        ))}
      </nav>

      {/* Quiet link to the front-door medication list */}
      <div
        className="mt-8 p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--sand)' }}
      >
        <p className="font-body text-lg text-[#0F2E30] max-w-[54ch]">
          {lang === 'es'
            ? 'Antes de llamar a un hospital, hogar o agencia, tenga a mano todos los medicamentos y dosis.'
            : 'Before calling a hospital, care home, or agency, keep all medications and doses in one place.'}
        </p>
        <a
          href="/builder"
          className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full font-body font-semibold text-base shrink-0 border-2 border-[#0F2E30] text-[#0F2E30] hover:bg-[#0F2E30] hover:text-[#F4EFE6] transition"
        >
          {lang === 'es' ? 'Crear lista de medicamentos' : 'Build medication list'}
        </a>
      </div>

      <CareDetailsExpander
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

      <CareCoordinationLine
        text={{
          es: 'Coordinar cuidadores, citas, enfermeros y cambios de medicamentos a la vez suele ser la parte más difícil para una familia, sobre todo desde lejos. Si necesita supervisión farmacéutica continua para ordenar esa pieza, puede ver nuestros servicios o conversar 15 minutos sin costo.',
          en: 'Coordinating caregivers, appointments, nurses, and medication changes at once is often the hardest part for a family, especially from afar. If you need ongoing pharmacist oversight for the medication side, you can review our services or schedule a free 15-minute conversation.',
        }}
      />
    </CareLayout>
  );
}
