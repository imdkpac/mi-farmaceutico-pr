import React from 'react';
import { Link } from 'react-router-dom';
import { Pill, BookOpen, Stethoscope, Phone, ChevronRight, Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import Logo3DButton from '../components/Logo3DButton';


const translations = {
  es: {
    hero: {
      heading: 'Empiece aquí su lista de medicamentos, gratis y privada',
      tapHint: 'Toque el logo',
      privacy: 'Su información nunca sale de su dispositivo.',
    },
    builder: {
      phoneCta: '¿Prefiere hablar con un farmacéutico?',
      phoneNumber: '(787) 667-6560',
    },
    features: {
      title: 'Más herramientas para su salud',
      pill: {
        title: 'Lista de Medicamentos',
        desc: 'La herramienta más popular. Cree una lista imprimible con todos sus medicamentos, dosis y horarios.',
      },
      guide: {
        title: 'Guía de Salud PR',
        desc: 'Encuentre hospitales, hogares de ancianos, compare costos y prepare su próxima cita médica.',
      },
      learn: {
        title: 'Aprende sobre tu salud',
        desc: 'Información clara sobre enfermedades comunes, sus medicamentos y cómo usarlos correctamente.',
      },
      services: {
        title: 'Servicios Profesionales',
        desc: 'Consulta farmacéutica personalizada para usted o sus padres. Supervisión remota y visitas a domicilio.',
      },
    },
    trust: {
      title: 'Por qué confían en nosotros',
      licensed: 'Farmacéutico licenciado en Puerto Rico y Florida',
      independent: 'Práctica independiente — sin conflictos de interés',
      bilingual: 'Atención en español e inglés',
      secure: 'Su información se guarda solo en su dispositivo',
    },
    emergency: 'Emergencias: llame al 9-1-1',
    crisis: 'Línea PAS (salud mental 24/7): 1-888-672-7622',
  },
  en: {
    hero: {
      heading: 'Start your free, private medication list here',
      tapHint: 'Tap the logo',
      privacy: 'Your information never leaves this device.',
    },
    builder: {
      phoneCta: 'Prefer to talk to a pharmacist?',
      phoneNumber: '(787) 667-6560',
    },
    features: {
      title: 'More Tools for Your Health',
      pill: {
        title: 'Medication List',
        desc: 'Our most popular tool. Create a printable list with all your medications, doses, and schedules.',
      },
      guide: {
        title: 'PR Health Guide',
        desc: 'Find hospitals, nursing homes, compare costs, and prepare for your next medical appointment.',
      },
      learn: {
        title: 'Learn About Your Health',
        desc: 'Clear information about common conditions, their medications, and how to use them correctly.',
      },
      services: {
        title: 'Professional Services',
        desc: 'Personalized pharmacy consultation for you or your parents. Remote monitoring and home visits.',
      },
    },
    trust: {
      title: 'Why Families Trust Us',
      licensed: 'Licensed pharmacist in Puerto Rico and Florida',
      independent: 'Independent practice — no conflicts of interest',
      bilingual: 'Care in Spanish and English',
      secure: 'Your information is stored only on your device',
    },
    emergency: 'Emergencies: call 9-1-1',
    crisis: 'PAS Helpline (mental health 24/7): 1-888-672-7622',
  },
};

export default function HomePage() {
  const { lang } = useLanguage();
  const t = translations[lang];

  return (
    <div style={{ backgroundColor: 'var(--paper)' }}>
      {/* Single-entry Hero — 3D Logo opens the Builder */}
      <section className="pt-12 pb-10 sm:pt-16 sm:pb-12 px-6 sm:px-8" style={{ backgroundColor: 'var(--pine)' }}>
        <div className="max-w-2xl mx-auto text-center flex flex-col items-center">
          <h1 className="font-display text-2xl sm:text-4xl font-medium text-[#F4EFE6] leading-snug tracking-tight max-w-xl">
            {t.hero.heading}
          </h1>

          <div className="mt-9 mb-5 sm:mt-12 sm:mb-6">
            <Logo3DButton to="/builder" hint={t.hero.tapHint} />
          </div>

          <p className="font-body text-sm sm:text-base" style={{ color: 'var(--sage)' }}>
            {t.hero.privacy}
          </p>

          {/* Quiet phone link, lower so it does not compete with the logo */}
          <div className="mt-10 sm:mt-14 pt-5 border-t border-[#1A4A4D]/70 w-full max-w-sm">
            <a
              href="tel:7876676560"
              className="inline-flex items-center justify-center gap-1.5 font-body font-medium text-sm transition-colors hover:text-[#F4EFE6]"
              style={{ color: 'var(--sage)' }}
            >
              <Phone className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>
                {t.builder.phoneCta}{' '}
                <strong className="font-semibold text-[#F4EFE6] whitespace-nowrap">{t.builder.phoneNumber}</strong>
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* Quick Access Cards — Sand surfaces on paper */}
      <section className="py-16 px-6 sm:px-8" style={{ backgroundColor: 'var(--sand)' }}>
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#0F2E30] text-center mb-12">
            {t.features.title}
          </h2>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <a
              href="/builder"
              className="group p-8 transition"
              style={{ backgroundColor: 'var(--paper)', borderRadius: '28px', textDecoration: 'none', display: 'block' }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-5 transition"
                style={{ backgroundColor: 'var(--pine)' }}
              >
                <Pill className="w-7 h-7 text-[#F4EFE6]" strokeWidth={2} />
              </div>
              <h3 className="font-display text-xl font-medium text-[#0F2E30] mb-2">{t.features.pill.title}</h3>
              <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>{t.features.pill.desc}</p>
            </a>

            <Link
              to="/guia"
              className="group p-8 transition"
              style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-5 transition"
                style={{ backgroundColor: 'var(--deep-pine)' }}
              >
                <Stethoscope className="w-7 h-7 text-[#F4EFE6]" strokeWidth={2} />
              </div>
              <h3 className="font-display text-xl font-medium text-[#0F2E30] mb-2">{t.features.guide.title}</h3>
              <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>{t.features.guide.desc}</p>
            </Link>

            <Link
              to="/aprende"
              className="group p-8 transition"
              style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-5 transition"
                style={{ backgroundColor: 'var(--sage)' }}
              >
                <BookOpen className="w-7 h-7 text-[#0F2E30]" strokeWidth={2} />
              </div>
              <h3 className="font-display text-xl font-medium text-[#0F2E30] mb-2">{t.features.learn.title}</h3>
              <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>{t.features.learn.desc}</p>
            </Link>

            <Link
              to="/servicios"
              className="group p-8 transition"
              style={{ backgroundColor: 'var(--paper)', borderRadius: '28px' }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-5 transition"
                style={{ backgroundColor: 'var(--flamboyan)' }}
              >
                <Heart className="w-7 h-7 text-[#F4EFE6]" strokeWidth={2} />
              </div>
              <h3 className="font-display text-xl font-medium text-[#0F2E30] mb-2">{t.features.services.title}</h3>
              <p className="font-body text-base leading-relaxed" style={{ color: 'var(--muted-ink)' }}>{t.features.services.desc}</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Trust Bar — Paper bg, sand cards */}
      <section className="py-16 px-6 sm:px-8" style={{ backgroundColor: 'var(--paper)' }}>
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F2E30] text-center mb-10">
            {t.trust.title}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {[t.trust.licensed, t.trust.independent, t.trust.bilingual, t.trust.secure].map((text, i) => (
              <div
                key={i}
                className="flex items-start gap-4 p-6"
                style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'var(--pine)' }}
                >
                  <Heart className="w-5 h-5 text-[#F4EFE6]" strokeWidth={2} />
                </div>
                <p className="font-body font-medium text-base text-[#0F2E30] leading-relaxed pt-1">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Footer — Pine */}
      <section className="py-12 px-6 sm:px-8" style={{ backgroundColor: 'var(--pine)' }}>
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <p className="font-display text-xl font-medium" style={{ color: 'var(--flamboyan)' }}>{t.emergency}</p>
          <p className="font-body text-base" style={{ color: 'var(--sage)' }}>{t.crisis}</p>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="tel:911"
              className="btn-capsule"
              style={{ backgroundColor: 'var(--flamboyan)', color: 'var(--paper)' }}
            >
              <Phone className="w-5 h-5" strokeWidth={2.5} />
              9-1-1
            </a>
            <a
              href="tel:18886727622"
              className="btn-capsule"
              style={{ backgroundColor: 'var(--deep-pine)', color: 'var(--paper)' }}
            >
              <Phone className="w-5 h-5" strokeWidth={2.5} />
              1-888-672-7622
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
