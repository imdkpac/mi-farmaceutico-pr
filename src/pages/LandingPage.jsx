import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone, EnvelopeSimple, Shield, ShieldCheck, CheckCircle, ClipboardText,
  Medal, Globe, CaretDown,
  MapPin,
  CalendarBlank, ArrowUpRight
} from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import CheckoutModal from '../components/CheckoutModal';
import { refundCopy } from '../lib/refundPolicy';

function conciergeSpotsEs() {
  const fallback = '3 espacios disponibles';
  try {
    const month = new Date()
      .toLocaleDateString('es-PR', { month: 'long', timeZone: 'America/Puerto_Rico' })
      .trim()
      .toLowerCase();
    if (!month || !/^[a-záéíóúüñ]+$/.test(month)) return fallback;
    return `3 espacios disponibles en ${month}`;
  } catch {
    return fallback;
  }
}

/* ─── Translations ─── */
const translations = {
  en: {
    hero: {
      title: "Your Parents' Medication Guardian in ", location: 'Puerto Rico',
      subtitle: 'Clinical pharmacist oversight for families caring for aging parents in Puerto Rico — locally or from afar.',
      ctaPrimary: 'Schedule Free Consultation',
      credRole: 'Clinical Pharmacist',
      credCentro: 'Independent Contractor Pharmacist at Centro Médico de Puerto Rico',
      creds: [
        'Puerto Rico & Florida Licensed Pharmacist',
        'Pharm.D., Nova Southeastern University',
        'Hospital, community & former nuclear pharmacy experience',
      ],
    },
    trust: {
      licensed: 'PR & FL Licensed Pharmacist', hipaa: 'HIPAA Compliant',
      bilingual: 'English / Spanish Bilingual', focused: '100% Medication Safety Focused',
    },
    howItWorks: {
      title: 'How It Works',
      subtitle: 'Three simple steps to get a clinical pharmacist on your side.',
      step1: {
        title: 'You Share',
        desc: "Build your parent's medication list in our free tool. Your information never leaves this device.",
        cta: 'Create Medication List',
      },
      step2: {
        title: 'Free 15-Min Call',
        desc: 'We review the list together on a brief video call and recommend the right level of care.',
        cta: 'Schedule Free Call',
      },
      step3: {
        title: 'Ongoing Support',
        desc: 'Start with a single session or keep a dedicated pharmacist reviewing medications every month.',
        cta: 'See the Services',
      },
      serviceArea: 'In-person core area: San Juan Metro, Bayamón, Carolina, and Guaynabo. Remote support for families anywhere.',
    },
    pricing: {
      sectionTitle: 'Services',
      sectionSubtitle: 'Start small or choose ongoing monthly oversight.',
      startTitle: 'To start',
      startIntro: 'A focused session or an in-person home audit.',
      monthlyTitle: 'Monthly oversight',
      monthlyIntro: 'A clinical pharmacist follows every medication change month to month.',
      compareTitle: 'Compare monthly plans',
      compareRows: [
        { label: 'Reply time', foundation: 'Next business day', enhanced: 'Same business day', concierge: 'Within 4 business hours' },
        { label: 'Home visits', foundation: 'Remote', enhanced: '2 visits / year', concierge: '1 visit / month' },
        { label: 'Coordination', foundation: 'Pharmacy', enhanced: 'Pharmacy & prescribers', concierge: 'Caregiver, family, pharmacy, prescribers, nurse, or PT' },
        { label: 'Pillbox and organization', foundation: '—', enhanced: 'At the 2 yearly visits, plus family photos in between', concierge: 'At the monthly home visit' },
      ],
      transitionTitle: 'After the hospital',
      transitionIntro: 'Focused medication reconciliation during the first 14 days back home.',
      perMonth: '/mo',
      oneTimeLabel: 'one-time',
      badges: {
        popular: 'Most chosen',
      },
      subscriptions: {
        foundation: {
          name: 'Foundation',
          amount: '$110',
          period: '/mo',
          forWhom: 'Stable medications with remote monthly oversight.',
          includes: [
            'Monthly medication review',
            'Pharmacy coordination and family report',
            'Next business day reply',
          ],
          cta: 'Get started',
        },
        enhanced: {
          name: 'Enhanced',
          amount: '$195',
          period: '/mo',
          forWhom: 'Changing regimens: several medications or doctors.',
          includes: [
            'Monthly medication review and family report',
            'Same business day reply',
            'Direct coordination with the pharmacy and prescribers',
            '2 home visits a year with pillbox, organization, storage, and expiration review',
            'Between visits, send photos of the pillbox and we review them remotely',
            'Device-technique and caregiver medication education',
            'Limited deprescribing recommendations',
          ],
          cta: 'Get started',
        },
        concierge: {
          name: 'Concierge',
          amount: '$325',
          period: '/mo',
          forWhom: 'Complex care, several specialists, or memory concerns.',
          includes: [
            'Reply within 4 business hours',
            '1 home visit every month with pillbox, organization, storage, and expiration review',
            'Coordination with the caregiver, family, pharmacy, prescribers, nurse, or PT',
            'Device-technique and caregiver medication education',
            'Quarterly deeper review and annual comprehensive review included',
            'Deprescribing recommendations',
            'Priority scheduling after a hospital stay',
          ],
          spots: '3 openings through December 2026.',
          cta: 'Get started',
        },
      },
      freeConsult: {
        line: 'Not sure which option fits? Start with a free 15-minute call — no card, no commitment.',
        cta: 'Schedule free call',
      },
      oneTime: {
        transition: {
          name: 'Transition of care',
          amount: '$650',
          forWhom: 'For the first 14 days at home after a hospital discharge.',
          includes: [
            'Check-in calls on days 1, 3, 7, and 14',
            '1 in-person home visit',
            'Full reconciliation of discharge list, prior meds, and pharmacy',
            'Closing report and clear plan for the family',
          ],
          cta: 'Reserve',
        },
        express: {
          name: 'Expedited transition',
          amount: '$850',
          forWhom: 'For a hospital discharge that needs same-day action.',
          includes: [
            'First call and home visit scheduled the same day',
            'Check-in calls on days 1, 3, 7, and 14',
            'Full reconciliation of discharge list, prior meds, and pharmacy',
            'Closing report and clear plan for the family',
          ],
          cta: 'Reserve',
        },
        homeVisit: {
          name: 'Home visit and audit',
          amount: '$350',
          forWhom: 'One in-person visit to review medications and home safety.',
          includes: [
            'In-person medication review at your parent’s home',
            'Screening for interactions, duplicates, and fall risks',
            'Storage, label, and pillbox organization check',
          ],
          cta: 'Reserve',
        },
        consultation: {
          name: '1-hour consultation',
          amount: '$70',
          forWhom: 'One focused hour with the medication list and your questions.',
          includes: [
            'One hour with the clinical pharmacist',
            'Line-by-line medication review',
            'Clear answers and practical next steps',
          ],
          cta: 'Reserve',
        },
      },
      b2b: {
        title: 'For hospitals and senior homes',
        subtitle: 'Clinical pharmacist coverage for a group of patients or residents.',
        transition10: {
          name: '10-patient transition', price: '$3,000', period: '/mo',
          desc: 'Post-discharge follow-up and reports for up to 10 patients each month.',
          cta: 'Write to us',
        },
        review10: {
          name: '10-resident review', price: '$2,000', period: '/mo',
          desc: 'Monthly clinical medication review for up to 10 residents.',
          cta: 'Write to us',
        },
        custom: 'Need coverage for a different group size? Write to us.',
        cta: 'Write to us',
      },
      refund: refundCopy('en').refund,
    },
    trustSection: {
      title: 'Why Families Trust Us',
      independent: {
        title: 'Independent Practice',
        desc: 'No insurance companies or pharmacy quotas. Every clinical recommendation puts your parent first.',
      },
      licensed: {
        title: 'Licensed & Clinical',
        desc: 'Led by Christian Portalatín, Pharm.D., licensed in PR and FL with hospital, community, and Centro Médico experience.',
      },
      diaspora: {
        title: 'Built for Distance',
        desc: 'English for you, Spanish for doctors and pharmacies on the island — bridging care from afar.',
      },
    },
    scope: {
      title: "What We Do (And Don't Do)",
      do: {
        title: 'What We Do',
        items: [
          'Medication reconciliation and safety monitoring',
          'Pharmacy and prescriber coordination',
          'In-home medication organization (Enhanced / Concierge)',
          'Monthly written family reports and post-hospital follow-up',
        ],
      },
      dont: {
        title: "What We Don't Do",
        items: [
          'Emergency or urgent medical care (call 9-1-1)',
          'Diagnose conditions or prescribe medications',
          "Replace your parent's primary doctor",
          'Bill insurance or provide daily caregiving',
        ],
      },
    },
    faq: { title: 'Frequently Asked Questions' },
    finalCta: {
      title: 'Ready to Get Started?',
      subtitle: 'Schedule a free 15-minute call to review your parent’s medications and options.',
      cta: 'Schedule Free Consultation',
    },
    footer: {
      contact: 'Contact',
      quickLinks: 'Quick Links',
      legal: 'Legal',
      copyright: '© 2026 Lucesnegras LLC',
      license: 'Licensed Clinical Pharmacy Practice in Puerto Rico',
      creds: 'Professional pharmaceutical services by Christian Alexis Portalatín Cordero, Pharm.D. | Puerto Rico & Florida Licensed Pharmacist',
    },
  },
  es: {
    hero: {
      title: 'El Guardián de Medicamentos de Tus Padres en ', location: 'Puerto Rico',
      subtitle: 'Supervisión de un farmacéutico clínico para familias que cuidan a sus padres en Puerto Rico — desde la isla o desde lejos.',
      ctaPrimary: 'Agendar Consulta Gratis',
      credRole: 'Farmacéutico Clínico',
      credCentro: 'Farmacéutico Contratista Independiente en el Centro Médico de Puerto Rico',
      creds: [
        'Farmacéutico licenciado en Puerto Rico y Florida',
        'Pharm.D., Nova Southeastern University',
        'Experiencia en farmacia hospitalaria, comunitaria y nuclear',
      ],
    },
    trust: {
      licensed: 'Licenciado en PR y Florida', hipaa: 'Cumplimiento HIPAA',
      bilingual: 'Bilingüe Inglés / Español', focused: '100% Seguridad de Medicamentos',
    },
    howItWorks: {
      title: 'Cómo Funciona',
      subtitle: 'Tres pasos claros para tener un farmacéutico clínico de tu lado.',
      step1: {
        title: 'Tú compartes',
        desc: 'Crea la lista de medicamentos en nuestra herramienta gratuita. Su información nunca sale de este dispositivo.',
        cta: 'Crear lista de medicamentos',
      },
      step2: {
        title: 'Consulta gratis (15 min)',
        desc: 'Revisamos la lista en una breve videollamada, aclaramos dudas y te orientamos sin compromiso.',
        cta: 'Agendar consulta gratis',
      },
      step3: {
        title: 'Tú descansas',
        desc: 'Eliges si empiezas con una sola sesión o con seguimiento mensual continuo de los medicamentos.',
        cta: 'Ver los servicios',
      },
      serviceArea: 'Visitas presenciales en Metro San Juan, Bayamón, Carolina y Guaynabo. Seguimiento remoto para familias en cualquier lugar.',
    },
    pricing: {
      sectionTitle: 'Servicios',
      sectionSubtitle: 'Empieza con una sesión puntual o elige seguimiento mensual.',
      startTitle: 'Para empezar',
      startIntro: 'Una sesión enfocada o una visita presencial al hogar.',
      monthlyTitle: 'Seguimiento mensual',
      monthlyIntro: 'Un farmacéutico clínico acompaña los medicamentos mes a mes.',
      compareTitle: 'Compara los planes mensuales',
      compareRows: [
        { label: 'Respuesta', foundation: 'Próximo día laborable', enhanced: 'Mismo día laborable', concierge: 'En 4 horas laborables' },
        { label: 'Visitas al hogar', foundation: 'Remoto', enhanced: '2 visitas al año', concierge: '1 visita cada mes' },
        { label: 'Coordinación', foundation: 'Farmacia', enhanced: 'Farmacia y médicos', concierge: 'Cuidador, familia, farmacia, médicos, enfermería o terapia física' },
        { label: 'Pastillero y organización', foundation: '—', enhanced: 'En las 2 visitas al año, y con fotos de la familia entre visitas', concierge: 'En la visita mensual al hogar' },
      ],
      transitionTitle: 'Después del hospital',
      transitionIntro: 'Reconciliación clínica durante los primeros 14 días de regreso a casa.',
      perMonth: '/mes',
      oneTimeLabel: 'pago único',
      badges: {
        popular: 'Más elegido',
      },
      subscriptions: {
        foundation: {
          name: 'Fundación',
          amount: '$110',
          period: '/mes',
          forWhom: 'Tratamiento estable con seguimiento mensual a distancia.',
          includes: [
            'Revisión mensual de medicamentos',
            'Coordinación con la farmacia e informe familiar',
            'Respuesta al próximo día laborable',
          ],
          cta: 'Empezar',
        },
        enhanced: {
          name: 'Mejorado',
          amount: '$195',
          period: '/mes',
          forWhom: 'Tratamientos que cambian: varios medicamentos o médicos.',
          includes: [
            'Revisión mensual de medicamentos e informe familiar',
            'Respuesta el mismo día laborable',
            'Coordinación directa con la farmacia y los médicos',
            '2 visitas al hogar al año con revisión del pastillero, la organización, el almacenamiento y las fechas de vencimiento',
            'Entre visitas, nos envías fotos del pastillero y las revisamos a distancia',
            'Educación sobre el uso de dispositivos y los medicamentos para el cuidador',
            'Recomendaciones limitadas para reducir medicamentos',
          ],
          cta: 'Empezar',
        },
        concierge: {
          name: 'Concierge',
          amount: '$325',
          period: '/mes',
          forWhom: 'Muchos medicamentos, especialistas o preocupación por memoria.',
          includes: [
            'Respuesta en 4 horas laborables',
            '1 visita al hogar cada mes con revisión del pastillero, la organización, el almacenamiento y las fechas de vencimiento',
            'Coordinación con el cuidador, la familia, la farmacia, los médicos, enfermería o terapia física',
            'Educación sobre el uso de dispositivos y los medicamentos para el cuidador',
            'Revisión profunda trimestral y revisión anual completa incluidas',
            'Recomendaciones para reducir medicamentos',
            'Prioridad después de una hospitalización',
          ],
          get spots() {
            return conciergeSpotsEs();
          },
          cta: 'Empezar',
        },
      },
      freeConsult: {
        line: '¿No sabes cuál servicio encaja? Empieza con una llamada gratis de 15 minutos, sin tarjeta ni compromiso.',
        cta: 'Agendar consulta gratis',
      },
      oneTime: {
        transition: {
          name: 'Transición de cuidado',
          amount: '$650',
          forWhom: 'Para los primeros 14 días en casa después del alta hospitalaria.',
          includes: [
            'Llamadas de seguimiento los días 1, 3, 7 y 14',
            '1 visita presencial en el hogar',
            'Reconciliación del alta, medicamentos previos y farmacia',
            'Informe de cierre y plan claro para la familia',
          ],
          cta: 'Reservar',
        },
        express: {
          name: 'Transición expedita',
          amount: '$850',
          forWhom: 'Para un alta hospitalaria que necesita atención el mismo día.',
          includes: [
            'Primera llamada y visita agendadas el mismo día',
            'Llamadas de seguimiento los días 1, 3, 7 y 14',
            'Reconciliación del alta, medicamentos previos y farmacia',
            'Informe de cierre y plan claro para la familia',
          ],
          cta: 'Reservar',
        },
        homeVisit: {
          name: 'Visita y auditoría en el hogar',
          amount: '$350',
          forWhom: 'Una visita presencial para revisar medicamentos y seguridad en casa.',
          includes: [
            'Revisión presencial de medicamentos en el hogar',
            'Evaluación de interacciones, duplicados y riesgo de caídas',
            'Revisión de almacenamiento, etiquetas y organización',
          ],
          cta: 'Reservar',
        },
        consultation: {
          name: 'Consulta de 1 hora',
          amount: '$70',
          forWhom: 'Una hora enfocada con la lista de medicamentos y tus preguntas.',
          includes: [
            'Una hora con el farmacéutico clínico',
            'Repaso de los medicamentos uno por uno',
            'Respuestas claras y próximos pasos concretos',
          ],
          cta: 'Reservar',
        },
      },
      b2b: {
        title: 'Para hospitales y hogares',
        subtitle: 'Cobertura de farmacia clínica para grupos de pacientes o residentes.',
        transition10: {
          name: 'Transición para 10 pacientes', price: '$3,000', period: '/mes',
          desc: 'Seguimiento post-alta e informes para hasta 10 pacientes cada mes.',
          cta: 'Escribir',
        },
        review10: {
          name: 'Revisión para 10 residentes', price: '$2,000', period: '/mes',
          desc: 'Revisión clínica mensual de medicamentos para hasta 10 residentes.',
          cta: 'Escribir',
        },
        custom: '¿Necesitas cobertura para otro tamaño de grupo? Escríbenos.',
        cta: 'Escribir',
      },
      refund: refundCopy('es').refund,
    },
    trustSection: {
      title: 'Por Qué las Familias Confían en Nosotros',
      independent: {
        title: 'Práctica Independiente',
        desc: 'Sin seguros ni cuotas de farmacia. Cada recomendación clínica responde solo a lo que necesita tu familiar.',
      },
      licensed: {
        title: 'Licenciado y Clínico',
        desc: 'Dirigido por Christian Portalatín, Pharm.D., licenciado en PR y FL con experiencia hospitalaria y en el Centro Médico.',
      },
      diaspora: {
        title: 'Hecho para la Distancia',
        desc: 'Inglés para ti, español para médicos y farmacias en la isla — cuidando los detalles aunque estés lejos.',
      },
    },
    scope: {
      title: 'Qué Hacemos (Y No Hacemos)',
      do: {
        title: 'Qué Hacemos',
        items: [
          'Reconciliación de medicamentos y monitoreo de seguridad',
          'Coordinación con farmacias y médicos prescriptores',
          'Organización de medicamentos en el hogar (Mejorado / Concierge)',
          'Informes mensuales a la familia y seguimiento tras un alta',
        ],
      },
      dont: {
        title: 'Qué No Hacemos',
        items: [
          'Emergencias médicas (llama al 9-1-1)',
          'Diagnosticar condiciones ni recetar medicamentos',
          'Reemplazar al médico de cabecera de tu familiar',
          'Facturar planes médicos ni proveer cuido diario',
        ],
      },
    },
    faq: { title: 'Preguntas Frecuentes' },
    finalCta: {
      title: '¿Listo para Empezar?',
      subtitle: 'Agenda una consulta gratis de 15 minutos para revisar la lista y ver tus opciones.',
      cta: 'Agendar Consulta Gratis',
    },
    footer: {
      contact: 'Contacto',
      quickLinks: 'Enlaces Rápidos',
      legal: 'Legal',
      copyright: '© 2026 Lucesnegras LLC',
      license: 'Práctica de Farmacia Clínica Licenciada en Puerto Rico',
      creds: 'Servicios farmacéuticos profesionales por Christian Alexis Portalatín Cordero, Pharm.D. | Farmacéutico Licenciado en Puerto Rico y Florida',
    },
  },
};

function Pill({ children }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-3 py-1 font-body text-base font-medium shrink-0 whitespace-nowrap"
      style={{ backgroundColor: 'var(--sand)', color: 'var(--pine)' }}
    >
      {children}
    </span>
  );
}

function PriceTag({ amount, period }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="font-display text-4xl sm:text-5xl font-bold leading-none text-[#0F2E30] tabular-nums">{amount}</span>
      <span className="font-body text-base text-[#0F2E30]">{period}</span>
    </p>
  );
}

const PLAN_IMAGES = {
  consult: {
    base: '/images/servicios/plans/mf-plan-consulta-70-3x2',
    alt: {
      es: 'Una persona en su sala conversa por videollamada en una laptop con un farmacéutico, con un pastillero y frascos de medicamentos sobre la mesa.',
      en: 'A person in their living room talks on a laptop video call with a pharmacist, with a pill organizer and medicine bottles on the table.',
    },
  },
  homeVisit: {
    base: '/images/servicios/plans/mf-plan-visita-350-3x2',
    alt: {
      es: 'Un farmacéutico, visto de espaldas, revisa los frascos de medicamentos de un gabinete de cocina junto a un adulto mayor en su hogar.',
      en: 'A pharmacist, seen from behind, checks medicine bottles in a kitchen cabinet with an older adult at home.',
    },
  },
  foundation: {
    base: '/images/servicios/plans/mf-plan-fundacion-110-3x2',
    alt: {
      es: 'Un adulto mayor en su sala conversa por videollamada en una tableta con un farmacéutico, con un pastillero semanal en la mesita al lado.',
      en: 'An older adult in his living room talks on a tablet video call with a pharmacist, with a weekly pill organizer on the side table.',
    },
  },
  enhanced: {
    base: '/images/servicios/plans/mf-plan-mejorado-195-3x2',
    alt: {
      es: 'Una hija fotografía con el teléfono el pastillero semanal de su madre en la mesa del comedor para enviárselo al farmacéutico, mientras su madre observa.',
      en: "A daughter photographs her mother's weekly pill organizer with her phone at the dining table to send to the pharmacist, while her mother looks on.",
    },
  },
  concierge: {
    base: '/images/servicios/plans/mf-plan-concierge-325-3x2',
    alt: {
      es: 'Durante la revisión mensual en el hogar, una cuidadora con uniforme claro repasa el pastillero con el adulto mayor mientras el farmacéutico, con uniforme verde pino, revisa los medicamentos.',
      en: 'During the monthly home review, a caregiver in light scrubs goes over the pill organizer with the older adult while the pharmacist, in a pine-green uniform, reviews the medicines.',
    },
  },
  transition: {
    base: '/images/servicios/plans/mf-plan-transicion-650-3x2',
    alt: {
      es: 'Un adulto mayor recién llegado del hospital descansa en el sofá mientras su hija ordena las bolsas de medicamentos del alta en la mesa.',
      en: 'An older adult just home from the hospital rests on the sofa while a daughter sorts the discharge medicine bags on the table.',
    },
  },
  transitionExpress: {
    base: '/images/servicios/plans/mf-plan-transicion-expedita-850-3x2',
    alt: {
      es: 'Un farmacéutico visto de espaldas llega a la puerta de una casa el mismo día del alta, recibido por el hijo, mientras el padre mayor espera adentro.',
      en: "A pharmacist seen from behind arrives at a home's front door on the day of discharge, welcomed by the son, while the older father waits inside.",
    },
  },
  'b2b-review': {
    base: '/images/servicios/plans/mf-plan-residentes-2000-3x2',
    alt: {
      es: 'En la sala común de un hogar de adultos mayores, un farmacéutico con uniforme verde pino, visto de espaldas, revisa un pastillero con una cuidadora del personal con uniforme claro, con residentes cerca.',
      en: "In a senior home's common room, a pharmacist in a pine-green uniform, seen from behind, reviews a pill organizer with a staff caregiver in light scrubs, with residents nearby.",
    },
  },
  'b2b-transition': {
    base: '/images/servicios/plans/mf-plan-transicion-10-3000-3x2',
    alt: {
      es: 'En el área de planificación de altas de un hospital con ventanas cerradas y aire acondicionado, un farmacéutico con uniforme verde pino coordina con una enfermera la revisión de medicamentos de los pacientes dados de alta.',
      en: 'In a hospital discharge-planning area with closed windows and air conditioning, a pharmacist in a pine-green uniform coordinates with a nurse on medication review for discharged patients.',
    },
  },
};

function PlanCardImage({ image, lang }) {
  if (!image) return null;
  return (
    <picture>
      <source srcSet={`${image.base}.avif`} type="image/avif" />
      <img
        src={`${image.base}.webp`}
        alt={image.alt[lang] || image.alt.es}
        width={1248}
        height={832}
        loading="lazy"
        decoding="async"
        className="block w-full aspect-[3/2] object-cover"
      />
    </picture>
  );
}

function PlanCard({ badges = [], image, lang = 'es', name, forWhom, prices, includes, note, headerMinHeight = 'md:min-h-[7rem]', children }) {
  return (
    <article className="overflow-hidden flex flex-col h-full" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
      <PlanCardImage image={image} lang={lang} />
      <div className="p-6 sm:p-8 flex flex-col flex-1">
        <div className={headerMinHeight}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-3xl font-medium text-[#0F2E30]">{name}</h3>
            {badges.length > 0 && badges.map((label) => <Pill key={label}>{label}</Pill>)}
          </div>
          <p className="font-body text-lg mt-2 leading-snug text-[#0F2E30]">{forWhom}</p>
        </div>
        <div className="mt-4 pb-5 border-b border-[#E2D6BF]" data-price-row="true">{prices}</div>
        <ul className="mt-5 space-y-2.5">
          {includes.map((item) => (
            <li key={item} className="flex items-start gap-3 font-body text-lg leading-snug text-[#0F2E30]">
              <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--pine)' }} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {note && <p className="font-body text-base mt-4 font-medium" style={{ color: 'var(--muted-ink)' }}>{note}</p>}
        <div className="mt-auto pt-6 space-y-3">{children}</div>
      </div>
    </article>
  );
}

function MonthlyCompare({ title, rows, plans, perMonth }) {
  return (
    <div className="mt-6 p-6 sm:p-8" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
      <h4 className="font-display text-2xl font-medium text-[#0F2E30] mb-5">{title}</h4>

      {/* Desktop / Tablet semantic table */}
      <div className="hidden md:block">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="table-header-rule">
              <th scope="col" className="py-3 pr-4 font-body text-base font-medium" style={{ color: 'var(--muted-ink)' }}>
                <span className="sr-only">Feature</span>
              </th>
              <th scope="col" className="py-3 px-4 font-display text-xl font-medium text-[#0F2E30]">
                {plans.foundation.name}{' '}
                <span className="font-body text-base font-normal tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                  {plans.foundation.amount}{perMonth}
                </span>
              </th>
              <th scope="col" className="py-3 px-4 font-display text-xl font-medium text-[#0F2E30]">
                {plans.enhanced.name}{' '}
                <span className="font-body text-base font-normal tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                  {plans.enhanced.amount}{perMonth}
                </span>
              </th>
              <th scope="col" className="py-3 pl-4 font-display text-xl font-medium text-[#0F2E30]">
                {plans.concierge.name}{' '}
                <span className="font-body text-base font-normal tabular-nums" style={{ color: 'var(--muted-ink)' }}>
                  {plans.concierge.amount}{perMonth}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-[#E2D6BF]/70 last:border-b-0">
                <th scope="row" className="py-3.5 pr-4 font-body text-lg font-medium text-[#0F2E30] whitespace-nowrap">
                  {row.label}
                </th>
                <td className="py-3.5 px-4 font-body text-lg text-[#0F2E30]">{row.foundation}</td>
                <td className="py-3.5 px-4 font-body text-lg font-medium text-[#0F2E30]">{row.enhanced}</td>
                <td className="py-3.5 pl-4 font-body text-lg text-[#0F2E30]">{row.concierge}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked comparison (zero sideways scroll at 390px) */}
      <div className="md:hidden space-y-5">
        {rows.map((row) => (
          <div key={row.label} className="pb-4 border-b border-[#E2D6BF] last:border-b-0 last:pb-0">
            <p className="font-display text-xl font-medium text-[#0F2E30] mb-2">{row.label}</p>
            <dl className="space-y-1.5 font-body text-base">
              <div className="flex items-baseline justify-between gap-4">
                <dt style={{ color: 'var(--muted-ink)' }}>{plans.foundation.name}</dt>
                <dd className="text-right text-[#0F2E30]">{row.foundation}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-medium text-[#0F2E30]">{plans.enhanced.name}</dt>
                <dd className="text-right font-medium text-[#0F2E30]">{row.enhanced}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt style={{ color: 'var(--muted-ink)' }}>{plans.concierge.name}</dt>
                <dd className="text-right text-[#0F2E30]">{row.concierge}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}

const CALENDLY_URL = 'https://calendly.com/mifarmaceuticoenpr';

function openCalendly() {
  window.open(CALENDLY_URL, '_blank', 'noopener,noreferrer');
}

export default function LandingPage() {
  const { lang } = useLanguage();
  const [faqOpen, setFaqOpen] = useState(null);
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const t = translations[lang];

  const checkoutCatalog = {
    foundation: {
      key: 'foundation',
      mode: 'subscription',
      name: t.pricing.subscriptions.foundation.name,
      price: t.pricing.subscriptions.foundation.amount,
      period: t.pricing.subscriptions.foundation.period,
    },
    enhanced: {
      key: 'enhanced',
      mode: 'subscription',
      name: t.pricing.subscriptions.enhanced.name,
      price: t.pricing.subscriptions.enhanced.amount,
      period: t.pricing.subscriptions.enhanced.period,
    },
    concierge: {
      key: 'concierge',
      mode: 'subscription',
      name: t.pricing.subscriptions.concierge.name,
      price: t.pricing.subscriptions.concierge.amount,
      period: t.pricing.subscriptions.concierge.period,
    },
    consult: {
      key: 'consult',
      mode: 'payment',
      name: t.pricing.oneTime.consultation.name,
      price: t.pricing.oneTime.consultation.amount,
      period: '',
    },
    homeVisit: {
      key: 'homeVisit',
      mode: 'payment',
      name: t.pricing.oneTime.homeVisit.name,
      price: t.pricing.oneTime.homeVisit.amount,
      period: '',
    },
    transition: {
      key: 'transition',
      mode: 'payment',
      name: t.pricing.oneTime.transition.name,
      price: t.pricing.oneTime.transition.amount,
      period: '',
    },
    transitionExpress: {
      key: 'transitionExpress',
      mode: 'payment',
      name: t.pricing.oneTime.express.name,
      price: t.pricing.oneTime.express.amount,
      period: '',
    },
  };
  const checkoutSelection = checkoutCatalog[checkoutPlan] || null;

  const faqs = [
    {
      q: lang === 'en' ? "Do you visit my parent's home unannounced?" : '¿Visitas la casa de mi familiar sin anunciar?',
      a: lang === 'en'
        ? 'Never. Every visit is scheduled in advance with your parent — and you are welcome to join by video.'
        : 'Nunca. Cada visita se coordina con anticipación con tu familiar y puedes unirte por videollamada si lo deseas.',
    },
    {
      q: lang === 'en' ? "How do you communicate with my parent's doctor?" : '¿Cómo te comunicas con el médico de mi familiar?',
      a: lang === 'en'
        ? 'We share clear clinical recommendations in SBAR format to support — never replace — your parent’s physician.'
        : 'Enviamos recomendaciones clínicas claras en formato SBAR para apoyar al médico, nunca para reemplazarlo.',
    },
    {
      q: lang === 'en' ? 'What if my parent lives outside San Juan?' : '¿Qué pasa si mi familiar vive fuera de San Juan?',
      a: lang === 'en'
        ? 'Metro San Juan, Bayamón, Carolina, Guaynabo, and Trujillo Alto are covered at standard rates. Dorado, Caguas, and Arecibo carry a travel fee; outside those areas, we offer remote Foundation oversight.'
        : 'El área metro (San Juan, Bayamón, Carolina, Guaynabo y Trujillo Alto) está incluida a tarifa estándar. Dorado, Caguas y Arecibo tienen cargo de viaje; fuera de esas zonas ofrecemos el plan Fundación remoto.',
    },
    {
      q: lang === 'en' ? 'How do I cancel a subscription?' : '¿Cómo cancelo una suscripción?',
      a: lang === 'en'
        ? "Subscriptions run month to month. You can cancel with 30 days' written notice."
        : 'Las suscripciones son de mes a mes. Puedes cancelar con un aviso por escrito de 30 días.',
    },
    {
      q: lang === 'en' ? 'Do you accept insurance?' : '¿Aceptan plan médico?',
      a: lang === 'en'
        ? 'No — we are a direct-pay practice so every clinical decision stays independent and focused on your parent.'
        : 'No. Operamos por pago directo para mantener nuestras recomendaciones clínicas independientes y enfocadas solo en tu familiar.',
    },
    {
      q: lang === 'en' ? 'How quickly can you start?' : '¿Qué tan rápido podemos empezar?',
      a: lang === 'en'
        ? 'Most families start within 3–5 business days after the initial call. For hospital discharges, we offer expedited same-day transition support.'
        : 'La mayoría de las familias comienzan en 3 a 5 días laborables tras la llamada inicial. Para altas hospitalarias contamos con transición expedita.',
    },
  ];

  return (
    <div style={{ backgroundColor: 'var(--paper)' }}>
      <CheckoutModal
        isOpen={Boolean(checkoutSelection)}
        onClose={() => setCheckoutPlan(null)}
        plan={checkoutSelection}
      />

      {/* Hero — Pine */}
      <section className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--pine)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-[#F4EFE6] leading-[1.06] tracking-[-0.02em] mb-5">
                {t.hero.title}{t.hero.location}
              </h1>
              <p className="font-body text-xl leading-relaxed mb-8 max-w-2xl" style={{ color: 'var(--sage)' }}>
                {t.hero.subtitle}
              </p>

              <div className="grid sm:grid-cols-2 gap-3.5 mb-8 max-w-2xl">
                {Object.values(t.trust).map((item, i) => (
                  <div key={i} className="inline-flex items-center gap-2">
                    <CheckCircle size={20} weight="regular" className="shrink-0" style={{ color: 'var(--sage)' }} aria-hidden="true" />
                    <span className="font-body text-lg" style={{ color: 'var(--sage)' }}>{item}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  type="button"
                  data-action="calendly"
                  data-plan="hero-consult"
                  onClick={openCalendly}
                  className="btn-capsule btn-capsule-primary min-h-[44px] text-lg px-8 py-4 inline-flex items-center justify-center gap-2"
                >
                  <CalendarBlank size={20} weight="regular" className="shrink-0" aria-hidden="true" />
                  <span>{t.hero.ctaPrimary}</span>
                </button>
              </div>
            </div>

            {/* Pharmacist profile card */}
            <div className="lg:col-span-5 p-8" style={{ backgroundColor: 'var(--deep-pine)', borderRadius: '28px' }}>
              <div className="w-40 h-40 rounded-full mx-auto mb-5 overflow-hidden" style={{ backgroundColor: 'var(--pine)' }}>
                <picture>
                  <source srcSet="/images/servicios/mf-servicios-retrato-1x1.avif" type="image/avif" />
                  <img
                    src="/images/servicios/mf-servicios-retrato-1x1.webp"
                    alt="Christian Alexis Portalatín Cordero, Pharm.D."
                    width={1024}
                    height={1024}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </picture>
              </div>
              <div className="text-center">
                <h2 className="font-display text-2xl font-medium text-[#F4EFE6] mb-1">
                  Christian Alexis Portalatín Cordero, Pharm.D.
                </h2>
                <p className="font-body text-lg font-medium mb-4" style={{ color: 'var(--sage)' }}>
                  {t.hero.credRole}
                </p>
                <p
                  className="font-body text-base font-medium text-[#F4EFE6] px-4 py-2.5 rounded-2xl mb-5"
                  style={{ backgroundColor: 'var(--pine)' }}
                >
                  {t.hero.credCentro}
                </p>
                <ul className="text-left space-y-2 font-body text-base" style={{ color: 'var(--sage)' }}>
                  {t.hero.creds.map((cred) => (
                    <li key={cred} className="flex items-start gap-2.5">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--sage)' }} />
                      <span>{cred}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — Paper */}
      <section id="how-it-works" className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--paper)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-4xl font-medium text-[#0F2E30] mb-3">{t.howItWorks.title}</h2>
            <p className="font-body text-xl" style={{ color: 'var(--muted-ink)' }}>{t.howItWorks.subtitle}</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {[
              { step: lang === 'es' ? 'Paso 1' : 'Step 1', icon: Phone, t: t.howItWorks.step1, action: 'builder' },
              { step: lang === 'es' ? 'Paso 2' : 'Step 2', icon: ClipboardText, t: t.howItWorks.step2, action: 'calendly' },
              { step: lang === 'es' ? 'Paso 3' : 'Step 3', icon: Shield, t: t.howItWorks.step3, action: 'scroll' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="p-7 sm:p-8 flex flex-col" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
                  <p className="font-body font-medium text-base mb-2" style={{ color: 'var(--flamboyan-ink)' }}>{item.step}</p>
                  <h3 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-[#0F2E30] mb-3">
                    <Icon size={28} weight="regular" className="shrink-0" style={{ color: 'var(--pine)' }} aria-hidden="true" />
                    <span>{item.t.title}</span>
                  </h3>
                  <p className="font-body text-lg leading-relaxed mb-6 flex-1" style={{ color: 'var(--muted-ink)' }}>
                    {item.t.desc}
                  </p>
                  <div className="mt-auto">
                    {item.action === 'builder' && (
                      <a href="/builder" className="btn-capsule btn-capsule-pine w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-base px-6 py-3">
                        <ClipboardText size={16} weight="regular" className="shrink-0" aria-hidden="true" />
                        <span>{item.t.cta}</span>
                      </a>
                    )}
                    {item.action === 'calendly' && (
                      <button type="button" data-action="calendly" data-plan="step2-consult" onClick={openCalendly} className="btn-capsule btn-capsule-primary w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-base px-6 py-3">
                        <CalendarBlank size={16} weight="regular" className="shrink-0" aria-hidden="true" />
                        <span>{item.t.cta}</span>
                      </button>
                    )}
                    {item.action === 'scroll' && (
                      <a href="#services" className="btn-capsule btn-capsule-pine w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-base px-6 py-3">
                        <ArrowUpRight size={16} weight="regular" className="shrink-0" aria-hidden="true" />
                        <span>{item.t.cta}</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 sm:p-6" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
            <p className="font-body text-lg inline-flex items-start sm:items-center gap-2 text-[#0F2E30]">
              <MapPin size={20} weight="regular" className="shrink-0 mt-1 sm:mt-0" style={{ color: 'var(--pine)' }} aria-hidden="true" />
              <span>{t.howItWorks.serviceArea}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Services — Sand */}
      <section id="services" className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--sand)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-6 lg:gap-x-10 mb-12">
            <div className="max-w-2xl lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:self-end">
              <h2 className="font-display text-4xl font-medium text-[#0F2E30] mb-3">{t.pricing.sectionTitle}</h2>
              <p className="font-body text-xl text-[#0F2E30]">{t.pricing.sectionSubtitle}</p>
            </div>

            <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2">
              <picture>
                <source srcSet="/images/servicios/mf-servicios-servicios-4x5.avif" type="image/avif" />
                <img
                  src="/images/servicios/mf-servicios-servicios-4x5.webp"
                  alt={
                    lang === 'es'
                      ? 'Un pastillero semanal abierto, un vaso de agua y una taza de café sobre una mesa de cocina de madera.'
                      : 'An open weekly pill organizer, a glass of water and a cup of coffee on a wooden kitchen table.'
                  }
                  width={895}
                  height={1120}
                  loading="lazy"
                  decoding="async"
                  className="block w-full h-auto rounded-[28px] object-cover"
                />
              </picture>
            </div>

            {/* 1. Free 15-minute conversation */}
            <div className="lg:col-span-8 lg:col-start-1 lg:row-start-2 lg:self-start p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
              <p className="font-body text-lg text-[#0F2E30] max-w-2xl">{t.pricing.freeConsult.line}</p>
              <button type="button" data-action="calendly" data-plan="free-consult" onClick={openCalendly} className="btn-capsule btn-capsule-pine min-h-[44px] shrink-0">
                {t.pricing.freeConsult.cta}
              </button>
            </div>
          </div>

          {/* 2. To start ($70 consult & $350 home visit) */}
          <h3 className="font-display text-3xl font-medium text-[#0F2E30] mb-2">{t.pricing.startTitle}</h3>
          <p className="font-body text-lg mb-6 text-[#0F2E30]">{t.pricing.startIntro}</p>
          <div className="grid md:grid-cols-2 gap-6 mb-14" data-plan-group="start">
            {[
              ['consult', t.pricing.oneTime.consultation],
              ['homeVisit', t.pricing.oneTime.homeVisit],
            ].map(([key, service]) => (
              <PlanCard
                key={key}
                badges={[]}
                image={PLAN_IMAGES[key]}
                lang={lang}
                headerMinHeight="md:min-h-[10rem] lg:min-h-[6.5rem]"
                name={service.name}
                forWhom={service.forWhom}
                prices={<PriceTag amount={service.amount} period={t.pricing.oneTimeLabel} />}
                includes={service.includes}
              >
                <button type="button" data-action="checkout" data-plan={key} onClick={() => setCheckoutPlan(key)} className="btn-capsule btn-capsule-pine w-full min-h-[44px]">
                  {service.cta}
                </button>
              </PlanCard>
            ))}
          </div>

          {/* 3. Monthly plans ($110, $195 Más elegido, $325) + Tier Comparison */}
          <h3 className="font-display text-3xl font-medium text-[#0F2E30] mb-2">{t.pricing.monthlyTitle}</h3>
          <p className="font-body text-lg mb-6 text-[#0F2E30]">{t.pricing.monthlyIntro}</p>
          <div className="grid lg:grid-cols-3 gap-6" data-plan-group="monthly">
            <PlanCard
              badges={[]}
              image={PLAN_IMAGES.foundation}
              lang={lang}
              headerMinHeight="lg:min-h-[7rem]"
              name={t.pricing.subscriptions.foundation.name}
              forWhom={t.pricing.subscriptions.foundation.forWhom}
              prices={<PriceTag amount={t.pricing.subscriptions.foundation.amount} period={t.pricing.perMonth} />}
              includes={t.pricing.subscriptions.foundation.includes}
            >
              <button type="button" data-action="checkout" data-plan="foundation" onClick={() => setCheckoutPlan('foundation')} className="btn-capsule btn-capsule-pine w-full min-h-[44px]">
                {t.pricing.subscriptions.foundation.cta}
              </button>
            </PlanCard>
            <PlanCard
              badges={[t.pricing.badges.popular]}
              image={PLAN_IMAGES.enhanced}
              lang={lang}
              headerMinHeight="lg:min-h-[7rem]"
              name={t.pricing.subscriptions.enhanced.name}
              forWhom={t.pricing.subscriptions.enhanced.forWhom}
              prices={<PriceTag amount={t.pricing.subscriptions.enhanced.amount} period={t.pricing.perMonth} />}
              includes={t.pricing.subscriptions.enhanced.includes}
            >
              <button type="button" data-action="checkout" data-plan="enhanced" onClick={() => setCheckoutPlan('enhanced')} className="btn-capsule btn-capsule-primary w-full min-h-[44px]">
                {t.pricing.subscriptions.enhanced.cta}
              </button>
            </PlanCard>
            <PlanCard
              badges={[]}
              image={PLAN_IMAGES.concierge}
              lang={lang}
              headerMinHeight="lg:min-h-[7rem]"
              name={t.pricing.subscriptions.concierge.name}
              forWhom={t.pricing.subscriptions.concierge.forWhom}
              prices={<PriceTag amount={t.pricing.subscriptions.concierge.amount} period={t.pricing.perMonth} />}
              includes={t.pricing.subscriptions.concierge.includes}
              note={t.pricing.subscriptions.concierge.spots}
            >
              <button type="button" data-action="checkout" data-plan="concierge" onClick={() => setCheckoutPlan('concierge')} className="btn-capsule btn-capsule-pine w-full min-h-[44px]">
                {t.pricing.subscriptions.concierge.cta}
              </button>
            </PlanCard>
          </div>

          <div className="mb-14">
            <MonthlyCompare
              title={t.pricing.compareTitle}
              rows={t.pricing.compareRows}
              plans={t.pricing.subscriptions}
              perMonth={t.pricing.perMonth}
            />
          </div>

          {/* 4. Hospital transitions ($650 & $850) */}
          <h3 className="font-display text-3xl font-medium text-[#0F2E30] mb-2">{t.pricing.transitionTitle}</h3>
          <p className="font-body text-lg mb-6 text-[#0F2E30]">{t.pricing.transitionIntro}</p>
          <div className="grid md:grid-cols-2 gap-6 mb-14" data-plan-group="transitions">
            {[
              ['transition', t.pricing.oneTime.transition],
              ['transitionExpress', t.pricing.oneTime.express],
            ].map(([key, service]) => (
              <PlanCard
                key={key}
                badges={[]}
                image={PLAN_IMAGES[key]}
                lang={lang}
                headerMinHeight="md:min-h-[9rem] lg:min-h-[6.5rem]"
                name={service.name}
                forWhom={service.forWhom}
                prices={<PriceTag amount={service.amount} period={t.pricing.oneTimeLabel} />}
                includes={service.includes}
              >
                <button type="button" data-action="checkout" data-plan={key} onClick={() => setCheckoutPlan(key)} className="btn-capsule btn-capsule-pine w-full min-h-[44px]">
                  {service.cta}
                </button>
              </PlanCard>
            ))}
          </div>

          {/* 5. Hospitals and senior homes ($2,000 & $3,000) */}
          <h3 className="font-display text-3xl font-medium text-[#0F2E30] mb-2">{t.pricing.b2b.title}</h3>
          <p className="font-body text-lg mb-6 text-[#0F2E30]">{t.pricing.b2b.subtitle}</p>
          <div className="grid md:grid-cols-2 gap-6 mb-6" data-plan-group="b2b">
            {[
              ['b2b-review', t.pricing.b2b.review10],
              ['b2b-transition', t.pricing.b2b.transition10],
            ].map(([plan, item]) => (
              <article key={plan} className="overflow-hidden flex flex-col h-full" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
                <PlanCardImage image={PLAN_IMAGES[plan]} lang={lang} />
                <div className="p-6 sm:p-8 flex flex-col flex-1">
                  <div className="md:min-h-[10rem] lg:min-h-[6.5rem]">
                    <h4 className="font-display text-3xl font-medium text-[#0F2E30]">{item.name}</h4>
                    <p className="font-body text-lg mt-2 leading-snug text-[#0F2E30]">{item.desc}</p>
                  </div>
                  <div className="mt-4 mb-6" data-price-row="true">
                    <PriceTag amount={item.price} period={item.period} />
                  </div>
                  <button type="button" data-action="calendly" data-plan={plan} onClick={openCalendly} className="btn-capsule btn-capsule-outline w-full min-h-[44px] mt-auto">
                    {item.cta}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-10">
            <p className="font-body text-lg text-[#0F2E30]">{t.pricing.b2b.custom}</p>
            <a href="mailto:portalatin@mifarmaceuticopr.com" className="btn-capsule btn-capsule-pine min-h-[44px] inline-flex items-center gap-2 shrink-0">
              <EnvelopeSimple size={20} weight="regular" className="shrink-0" aria-hidden="true" />
              <span>{t.pricing.b2b.cta}</span>
            </a>
          </div>

          {/* PENDING LEGAL REVIEW by Natalie Ramos. See src/lib/refundPolicy.js. Stated once on this page. */}
          <p className="font-body text-lg max-w-3xl text-[#0F2E30]">{t.pricing.refund}</p>
        </div>
      </section>

      {/* Trust — Paper */}
      <section className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--paper)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-4xl font-medium text-[#0F2E30]">{t.trustSection.title}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: ShieldCheck, t: t.trustSection.independent },
              { icon: Medal, t: t.trustSection.licensed },
              { icon: Globe, t: t.trustSection.diaspora },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="p-8" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
                  <h3 className="inline-flex items-center gap-2 font-display text-2xl font-medium text-[#0F2E30] mb-3">
                    <Icon size={24} weight="regular" className="shrink-0" style={{ color: 'var(--pine)' }} aria-hidden="true" />
                    <span>{item.t.title}</span>
                  </h3>
                  <p className="font-body text-lg leading-relaxed" style={{ color: 'var(--muted-ink)' }}>{item.t.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Scope — Sand */}
      <section className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--sand)' }}>
        <div className="max-w-5xl mx-auto">
          <h2 className="font-display text-4xl font-medium text-[#0F2E30] mb-10">{t.scope.title}</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="p-8" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
              <h3 className="font-display text-2xl font-medium text-[#0F2E30] mb-5">{t.scope.do.title}</h3>
              <ul className="space-y-3">
                {t.scope.do.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle size={20} weight="regular" className="shrink-0 mt-1" style={{ color: 'var(--pine)' }} aria-hidden="true" />
                    <span className="font-body text-lg text-[#0F2E30]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="p-8" style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}>
              <h3 className="font-display text-2xl font-medium text-[#0F2E30] mb-5">{t.scope.dont.title}</h3>
              <ul className="space-y-3">
                {t.scope.dont.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="font-bold text-lg leading-none mt-1" style={{ color: 'var(--flamboyan-ink)' }}>×</span>
                    <span className="font-body text-lg text-[#0F2E30]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ — Paper */}
      <section className="py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--paper)' }}>
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display text-4xl font-medium text-[#0F2E30] mb-10">{t.faq.title}</h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="overflow-hidden" style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}>
                <button
                  type="button"
                  aria-expanded={faqOpen === i}
                  aria-controls={`faq-answer-${i}`}
                  onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                  className="w-full min-h-[44px] flex items-center justify-between gap-2 p-6 text-left"
                >
                  <span className="font-display text-xl font-medium text-[#0F2E30] pr-4">{faq.q}</span>
                  <CaretDown size={20} weight="regular" className={`shrink-0 transition-transform ${faqOpen === i ? 'rotate-180' : ''}`} style={{ color: 'var(--pine)' }} aria-hidden="true" />
                </button>
                <div id={`faq-answer-${i}`} hidden={faqOpen !== i}>
                  <div className="px-6 pb-6">
                    <p className="font-body text-lg leading-relaxed text-[#0F2E30]">{faq.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA — Pine */}
      <section className="relative overflow-hidden py-16 sm:py-20 px-6 sm:px-8" style={{ backgroundColor: 'var(--pine)' }}>
        <picture aria-hidden="true" className="pointer-events-none select-none">
          <source srcSet="/images/servicios/mf-servicios-contacto-16x9.avif" type="image/avif" />
          <img
            src="/images/servicios/mf-servicios-contacto-16x9.webp"
            alt=""
            aria-hidden="true"
            width={1344}
            height={756}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        </picture>
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ backgroundColor: 'rgba(15, 46, 48, 0.85)' }} />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <h2 className="font-display text-4xl font-medium text-[#F4EFE6] mb-4">{t.finalCta.title}</h2>
          <p className="font-body text-xl mb-8" style={{ color: 'var(--sage)' }}>{t.finalCta.subtitle}</p>
          <button type="button" data-action="calendly" data-plan="final-consult" onClick={openCalendly} className="btn-capsule btn-capsule-primary min-h-[44px] inline-flex items-center gap-2">
            <CalendarBlank size={20} weight="regular" className="shrink-0" aria-hidden="true" />
            <span>{t.finalCta.cta}</span>
          </button>
        </div>
      </section>

      {/* Footer — Deep Pine */}
      <footer className="py-12 px-6 sm:px-8" style={{ backgroundColor: 'var(--deep-pine)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="font-display text-lg font-medium text-[#F4EFE6] mb-4">{t.footer.contact}</h3>
              <div className="flex flex-col items-start gap-2 font-body text-base" style={{ color: 'var(--sage)' }}>
                <p className="inline-flex items-center gap-2">
                  <Phone size={16} weight="regular" className="shrink-0" aria-hidden="true" />
                  <span>(787) 667-6560</span>
                </p>
                <p className="inline-flex items-center gap-2">
                  <EnvelopeSimple size={16} weight="regular" className="shrink-0" aria-hidden="true" />
                  <span>portalatin@mifarmaceuticopr.com</span>
                </p>
              </div>
            </div>
            <div>
              <h3 className="font-display text-lg font-medium text-[#F4EFE6] mb-4">{t.footer.quickLinks}</h3>
              <div className="flex flex-col items-start font-body text-base" style={{ color: 'var(--sage)' }}>
                <a href="/#how-it-works" className="min-h-[44px] inline-flex items-center hover:text-[#F4EFE6] transition">{t.howItWorks.title}</a>
                <a href="/#services" className="min-h-[44px] inline-flex items-center hover:text-[#F4EFE6] transition">{t.pricing.sectionTitle}</a>
              </div>
            </div>
            <div>
              <h3 className="font-display text-lg font-medium text-[#F4EFE6] mb-4">{t.footer.legal}</h3>
              <p className="font-body text-base mb-2" style={{ color: 'var(--sage)' }}>{t.footer.license}</p>
              <Link to="/acuerdo-de-servicio" className="font-body text-base min-h-[44px] inline-flex items-center hover:text-[#F4EFE6] transition" style={{ color: 'var(--sage)' }}>
                {lang === 'es' ? 'Acuerdo de servicio' : 'Service agreement'}
              </Link>
            </div>
          </div>
          <div className="border-t pt-8 text-center" style={{ borderColor: 'var(--pine)' }}>
            <p className="font-body text-base mb-2" style={{ color: 'var(--sage)' }}>{t.footer.copyright}</p>
            <p className="font-body text-base" style={{ color: 'var(--sage)' }}>{t.footer.creds}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
