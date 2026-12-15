import React from 'react';

export default function WhoPaysRows({ year, lang = 'es' }) {
  const isEs = lang !== 'en';

  return (
    <section
      aria-label={isEs ? 'Quién paga por enfermería en el hogar' : 'Who pays for home health'}
      className="mt-6 p-5 sm:p-6"
      style={{ backgroundColor: 'var(--sand)', borderRadius: '28px' }}
    >
      <dl className="divide-y divide-[#0F2E30]/15">
        {/* Row 1: Original Medicare */}
        <div className="py-4 first:pt-0 last:pb-0 sm:grid sm:grid-cols-12 sm:items-baseline gap-2 sm:gap-6">
          <dt className="sm:col-span-4 font-body text-base font-semibold text-[#0F2E30]">
            {isEs ? 'Medicare Original' : 'Original Medicare'}
          </dt>
          <dd className="sm:col-span-8 mt-1 sm:mt-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[#0F2E30]">
            <span className="font-display text-3xl font-medium leading-none tabular-nums">$0</span>
            <span className="font-body text-lg leading-snug">
              {isEs
                ? 'si cualifica (orden médica y confinado al hogar).'
                : 'if eligible (doctor order and homebound).'}
            </span>
          </dd>
        </div>

        {/* Row 2: Medicare Advantage or Plan Vital */}
        <div className="py-4 first:pt-0 last:pb-0 sm:grid sm:grid-cols-12 sm:items-baseline gap-2 sm:gap-6">
          <dt className="sm:col-span-4 font-body text-base font-semibold text-[#0F2E30]">
            {isEs ? 'Medicare Advantage o Plan Vital' : 'Medicare Advantage or Plan Vital'}
          </dt>
          <dd className="sm:col-span-8 mt-1 sm:mt-0 font-body text-lg leading-snug text-[#0F2E30]">
            {isEs
              ? `Según su plan. Confirme con su plan (${year}).`
              : `Depends on your plan. Confirm with your plan (${year}).`}
          </dd>
        </div>

        {/* Row 3: Private pay */}
        <div className="py-4 first:pt-0 last:pb-0 sm:grid sm:grid-cols-12 sm:items-baseline gap-2 sm:gap-6">
          <dt className="sm:col-span-4 font-body text-base font-semibold text-[#0F2E30]">
            {isEs ? 'Pago privado' : 'Private pay'}
          </dt>
          <dd className="sm:col-span-8 mt-1 sm:mt-0 font-body text-lg leading-snug text-[#0F2E30]">
            {isEs
              ? 'No existe una tarifa privada confiable publicada para Puerto Rico; llame a cada agencia para cotización privada.'
              : 'No reliable private-pay rate is published for Puerto Rico; call each agency directly for private-pay quotes.'}
          </dd>
        </div>
      </dl>
    </section>
  );
}
