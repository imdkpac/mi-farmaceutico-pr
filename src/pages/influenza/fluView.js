const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

const MONTHS_SHORT = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const GUIDANCE_URL = 'https://www.cdc.gov/flu/highrisk/65over.htm';
const RISE_WEEK = '2026-10-03';

function parts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function longDate(iso, lang) {
  const { y, m, d } = parts(iso);
  if (lang === 'en') return `${MONTHS.en[m - 1]} ${d}, ${y}`;
  return `${d} de ${MONTHS.es[m - 1]} de ${y}`;
}

export function shortDate(iso, lang) {
  const { d, m } = parts(iso);
  const month = MONTHS_SHORT[lang][m - 1];
  return lang === 'en' ? `${month} ${d}` : `${d} ${month}`;
}

function rangeLabel(startIso, endIso, lang) {
  const a = parts(startIso);
  const b = parts(endIso);
  if (a.y === b.y) {
    if (lang === 'en') {
      return `${MONTHS.en[a.m - 1]} ${a.d} to ${MONTHS.en[b.m - 1]} ${b.d}, ${b.y}`;
    }
    return `${a.d} de ${MONTHS.es[a.m - 1]} al ${b.d} de ${MONTHS.es[b.m - 1]} de ${b.y}`;
  }
  if (lang === 'en') return `${longDate(startIso, lang)} to ${longDate(endIso, lang)}`;
  return `${longDate(startIso, lang)} al ${longDate(endIso, lang)}`;
}

function oneDecimal(value) {
  return Number(value).toFixed(1);
}

function roundedPct(value) {
  return Math.round(value);
}

export function peakWeek(weeks) {
  return weeks.reduce((best, week) => {
    if (week.lowReporting) return best;
    if (!best || week.admissions > best.admissions) return week;
    return best;
  }, null);
}

export function latestCompleteWeek(weeks) {
  for (let i = weeks.length - 1; i >= 0; i -= 1) {
    if (!weeks[i].lowReporting) return weeks[i];
  }
  return null;
}

export function toChartRows(weeks) {
  const rows = weeks.map((week) => ({
    ...week,
    solid: week.lowReporting ? null : week.admissions,
    low: null,
  }));
  weeks.forEach((week, index) => {
    if (!week.lowReporting) return;
    rows[index].low = week.admissions;
    if (index > 0) rows[index - 1].low = weeks[index - 1].admissions;
  });
  return rows;
}

function byAge(rows, season, ageKey) {
  return rows.find((row) => row.season === season && row.ageKey === ageKey) || null;
}

export function toVaxChart(rows) {
  const seasons = [...new Set(rows.map((row) => row.season))].sort();
  return seasons.map((season) => {
    const older = byAge(rows, season, '65plus');
    const younger = byAge(rows, season, '18to64');
    const spread = (row) => (
      row ? [Number((row.estimate - row.ciLow).toFixed(2)), Number((row.ciHigh - row.estimate).toFixed(2))] : [0, 0]
    );
    return {
      season,
      older: older ? older.estimate : null,
      olderError: spread(older),
      younger: younger ? younger.estimate : null,
      youngerError: spread(younger),
    };
  });
}

function hospitalLine(week, lang) {
  if (week.percentReporting == null || week.hospitalsReporting == null) {
    return lang === 'en'
      ? 'CDC did not publish how many hospitals reported.'
      : 'El CDC no publicó cuántos hospitales reportaron.';
  }
  const count = week.hospitalsReporting;
  const pct = roundedPct(week.percentReporting);
  if (lang === 'en') {
    const noun = count === 1 ? 'hospital' : 'hospitals';
    return `${count} ${noun}, ${pct}% reporting`;
  }
  const noun = count === 1 ? 'hospital' : 'hospitales';
  return `${count} ${noun}, ${pct}% reportando`;
}

function weekNote(week, lang) {
  if (week.lowReporting) return lang === 'en' ? 'Incomplete' : 'Incompleta';
  if (week.percentReporting == null) return lang === 'en' ? 'Hospitals not published' : 'Hospitales no publicados';
  return '';
}

function intervalsOverlap(a, b) {
  return a.ciLow <= b.ciHigh && b.ciLow <= a.ciHigh;
}

function listAnd(items, lang) {
  if (items.length <= 1) return items[0] || '';
  const last = items[items.length - 1];
  const head = items.slice(0, -1).join(', ');
  return lang === 'en' ? `${head} and ${last}` : `${head} y ${last}`;
}

export function buildView(lang, data) {
  const weeks = data.admissions.weeks;
  const peak = peakWeek(weeks);
  const latest = latestCompleteWeek(weeks);
  const vaxRows = data.vaccination.rows;
  const seasons = [...new Set(vaxRows.map((row) => row.season))].sort();
  const latestSeason = seasons[seasons.length - 1];
  const olderRows = seasons.map((season) => byAge(vaxRows, season, '65plus')).filter(Boolean);
  const latestOlder = byAge(vaxRows, latestSeason, '65plus');
  const latestYounger = byAge(vaxRows, latestSeason, '18to64');
  const previousOlder = olderRows.length > 1 ? olderRows[olderRows.length - 2] : null;
  const consulted = longDate(data.consultedOn, lang);
  const span = weeks.length
    ? rangeLabel(weeks[0].weekEnding, weeks[weeks.length - 1].weekEnding, lang)
    : '';
  const threshold = data.admissions.lowReportingBelowPct;
  const missing = weeks.filter((week) => week.percentReporting == null);
  const renamed = olderRows.filter((row) => row.sourceDimension !== '>=65 Years');

  const es = lang !== 'en';

  const previousSentence = (() => {
    if (!previousOlder || !latestOlder) return '';
    const wide = previousOlder.unreliable || (previousOlder.ciHigh - previousOlder.ciLow) >= 10;
    if (!wide && !intervalsOverlap(previousOlder, latestOlder)) return '';
    const overlap = intervalsOverlap(previousOlder, latestOlder);
    if (es) {
      const mark = previousOlder.unreliable ? ' El CDC incluye el símbolo ‡ en ese intervalo.' : '';
      const compare = overlap
        ? `Ese rango cruza el de ${latestOlder.season} (${oneDecimal(latestOlder.ciLow)}% a ${oneDecimal(latestOlder.ciHigh)}%). La diferencia entre temporadas no es una cifra firme.`
        : `Ese rango no cruza el de ${latestOlder.season}, y aun así es ancho.`;
      return `En ${previousOlder.season} el estimado para los 65 años o más es ${oneDecimal(previousOlder.estimate)}%, con un intervalo de ${oneDecimal(previousOlder.ciLow)}% a ${oneDecimal(previousOlder.ciHigh)}%.${mark} ${compare}`;
    }
    const mark = previousOlder.unreliable ? ' CDC includes the ‡ mark on that interval.' : '';
    const compare = overlap
      ? `That range crosses ${latestOlder.season} (${oneDecimal(latestOlder.ciLow)}% to ${oneDecimal(latestOlder.ciHigh)}%). The difference between seasons is not a firm number.`
      : `That range does not cross ${latestOlder.season}, and it is still wide.`;
    return `In ${previousOlder.season} the estimate for adults 65 and older is ${oneDecimal(previousOlder.estimate)}%, with an interval of ${oneDecimal(previousOlder.ciLow)}% to ${oneDecimal(previousOlder.ciHigh)}%.${mark} ${compare}`;
  })();

  const renamedSentence = renamed.length
    ? (es
      ? `En ${listAnd(renamed.map((row) => row.season), lang)} el CDC nombra el grupo ${listAnd(renamed.map((row) => row.sourceDimension), lang)}. En el gráfico ese grupo va con los 65 años o más. La tabla conserva el nombre original.`
      : `In ${listAnd(renamed.map((row) => row.season), lang)} CDC names the group ${listAnd([...new Set(renamed.map((row) => row.sourceDimension))], lang)}. On the chart that group sits with adults 65 and older. The table keeps the original name.`)
    : '';

  const copy = es
    ? {
      h1: 'La gripe esta temporada en Puerto Rico',
      lede: 'Cifras de los hospitales de la isla, para quien cuida a un adulto mayor en casa o desde lejos.',
      admissionsTitle: 'Admisiones hospitalarias cada semana',
      admissionsLede: `Nuevas admisiones con gripe confirmada en laboratorio, en hospitales de Puerto Rico, del ${span}.`,
      admissionsAxis: 'Admisiones',
      admissionsNote: `La línea punteada reportó menos del ${threshold}% de los hospitales, y no entra en el pico ni en la última semana completa.`,
      admissionsSource: `Fuente: CDC NHSN (${data.admissions.datasetId}), jurisdicción Puerto Rico. Consultado el ${consulted}.`,
      prev: 'Semana anterior',
      next: 'Semana siguiente',
      tableSummary: 'Ver la tabla de cada semana',
      tableCaption: 'Admisiones semanales por gripe confirmada en Puerto Rico',
      headers: ['Semana que termina', 'Admisiones', 'Hospitales', 'Porcentaje', 'Nota'],
      vaxTitle: 'Vacunación en las últimas tres temporadas',
      vaxLede: 'Adultos de 65 años o más, comparados con adultos de 18 a 64, al cierre de mayo de cada temporada.',
      vaxAxis: 'Porcentaje',
      vaxIntro: 'Estos porcentajes salen de una encuesta. No son un conteo de cada adulto en Puerto Rico, y no son cifras de Estados Unidos.',
      vaxMay: 'El punto de cada barra es el estimado de mayo, el cierre de temporada en este conjunto del CDC.',
      vaxLatest: latestOlder
        ? `En ${latestOlder.season}, el estimado para los 65 años o más es ${oneDecimal(latestOlder.estimate)}%, con un intervalo de ${oneDecimal(latestOlder.ciLow)}% a ${oneDecimal(latestOlder.ciHigh)}%. El intervalo es ancho: el porcentaje puede quedar varios puntos más arriba o más abajo.`
        : '',
      vaxYounger: latestYounger
        ? `En adultos de 18 a 64 años, el cierre de ${latestYounger.season} es ${oneDecimal(latestYounger.estimate)}% (intervalo ${oneDecimal(latestYounger.ciLow)}% a ${oneDecimal(latestYounger.ciHigh)}%).`
        : '',
      vaxLegend: 'La barra roja es de 65 años o más, la oscura es de 18 a 64, y la raya vertical es el intervalo del 95%.',
      vaxSource: `Fuente: CDC FluVaxView (${data.vaccination.datasetId}), Puerto Rico. Consultado el ${consulted}.`,
      vaxSummary: 'Ver intervalos de confianza',
      vaxCaption: 'Cobertura de la vacuna contra la gripe en Puerto Rico, cierre de mayo',
      vaxHeaders: ['Temporada', 'Grupo en el CDC', 'Estimado', 'Intervalo', 'Muestra'],
      familyTitle: '¿Qué significa para su familia?',
      familyIntro: 'Lo que sigue es lo que dice el CDC para la población, no una indicación para un familiar en particular.',
      familyP1: 'El CDC recomienda la vacuna anual contra la gripe a todas las personas desde los 6 meses de edad.',
      familyP2: 'Para los adultos de 65 años o más, el CDC prefiere la vacuna de dosis alta, la que lleva adyuvante, o la recombinante. Si ninguna de esas está disponible, el CDC indica que se use cualquier vacuna contra la gripe apropiada para la edad.',
      familyLink: 'Página del CDC: gripe en adultos de 65 años o más',
      pharmacistTitle: 'Del farmacéutico',
      pharmacistTodo: 'TODO. Falta el texto del farmacéutico. Tiene que escribir cuándo conviene preguntar por un antiviral, y qué riesgos tienen los medicamentos de venta libre para el catarro y la gripe en adultos mayores.',
      pharmacistCaveat: 'Hasta que ese texto esté, este bloque no dice qué medicamento usar.',
      closeTitle: 'Si quiere seguir',
      closeLede: 'Puede armar la lista de medicamentos en este dispositivo, o agendar la consulta gratis de 15 minutos.',
      listLabel: 'Abrir la lista de medicamentos',
      consultLabel: 'Agendar la consulta gratis de 15 minutos',
      footerLine: `Fuente: CDC NHSN y CDC FluVaxView, datos al ${consulted} · parte de los hospitales reporta cada semana`,
      footerSummary: 'Ver detalles',
      disclaimer: 'Información general, no un consejo médico personal.',
      empty: 'No hay datos de gripe para mostrar.',
      peakLabel: 'Pico de admisiones',
      latestLabel: 'Última semana completa',
      vaxLabel: 'Adultos de 65 años o más vacunados',
      peakWord: 'Pico',
      flag: 'Semana incompleta.',
      valueNoun: 'admisiones',
    }
    : {
      h1: 'Flu season in Puerto Rico',
      lede: 'Hospital figures from the island, for anyone caring for an older adult at home or from far away.',
      admissionsTitle: 'Hospital admissions each week',
      admissionsLede: `New lab-confirmed flu admissions in Puerto Rico hospitals, from ${span}.`,
      admissionsAxis: 'Admissions',
      admissionsNote: `The dashed line is a week when fewer than ${threshold}% of hospitals reported, so it stays out of the peak and the latest complete week.`,
      admissionsSource: `Source: CDC NHSN (${data.admissions.datasetId}), jurisdiction Puerto Rico. Consulted ${consulted}.`,
      prev: 'Previous week',
      next: 'Next week',
      tableSummary: 'See every week in a table',
      tableCaption: 'Weekly lab-confirmed flu admissions in Puerto Rico',
      headers: ['Week ending', 'Admissions', 'Hospitals', 'Percent', 'Note'],
      vaxTitle: 'Vaccination across the last three seasons',
      vaxLede: 'Adults 65 and older, compared with adults 18 to 64, at the May close of each season.',
      vaxAxis: 'Percent',
      vaxIntro: 'These percentages come from a survey. They are not a count of every adult in Puerto Rico, and they are not United States figures.',
      vaxMay: 'The point on each bar is the May estimate, the end of the season in this CDC dataset.',
      vaxLatest: latestOlder
        ? `In ${latestOlder.season}, the estimate for adults 65 and older is ${oneDecimal(latestOlder.estimate)}%, with an interval of ${oneDecimal(latestOlder.ciLow)}% to ${oneDecimal(latestOlder.ciHigh)}%. The interval is wide: the percentage can sit several points higher or lower.`
        : '',
      vaxYounger: latestYounger
        ? `For adults 18 to 64, the ${latestYounger.season} end-of-season estimate is ${oneDecimal(latestYounger.estimate)}% (interval ${oneDecimal(latestYounger.ciLow)}% to ${oneDecimal(latestYounger.ciHigh)}%).`
        : '',
      vaxLegend: 'The red bar is ages 65 and older, the dark bar is ages 18 to 64, and the vertical line is the 95% interval.',
      vaxSource: `Source: CDC FluVaxView (${data.vaccination.datasetId}), Puerto Rico. Consulted ${consulted}.`,
      vaxSummary: 'See confidence intervals',
      vaxCaption: 'Flu vaccination coverage in Puerto Rico, May end of season',
      vaxHeaders: ['Season', 'CDC group name', 'Estimate', 'Interval', 'Sample'],
      familyTitle: 'What this means for your family',
      familyIntro: 'What follows is CDC guidance for the public, not an instruction for a particular relative.',
      familyP1: 'CDC recommends a yearly flu vaccine for everyone 6 months and older.',
      familyP2: 'For adults 65 and older, CDC prefers a high-dose vaccine, an adjuvanted vaccine, or a recombinant vaccine. If none of those is available, CDC says to use any flu vaccine that is appropriate for the person\'s age.',
      familyLink: 'CDC page: flu in adults 65 and older',
      pharmacistTitle: 'From the pharmacist',
      pharmacistTodo: 'TODO. The pharmacist\'s wording is not written yet. It needs to cover when to ask about an antiviral, and the risks of over-the-counter cold and flu medicines in older adults.',
      pharmacistCaveat: 'Until that wording is in place, this block does not say which medicine to take.',
      closeTitle: 'If you want a next step',
      closeLede: 'You can build the medication list on this device, or book the free 15-minute consult.',
      listLabel: 'Open the medication list',
      consultLabel: 'Book the free 15-minute consult',
      footerLine: `Source: CDC NHSN and CDC FluVaxView, data as of ${consulted} · some hospitals report each week`,
      footerSummary: 'See the details',
      disclaimer: 'General information, not personal medical advice.',
      empty: 'There is no flu data to show.',
      peakLabel: 'Peak hospital admissions',
      latestLabel: 'Latest complete week',
      vaxLabel: 'Adults 65 and older vaccinated',
      peakWord: 'Peak',
      flag: 'Incomplete week.',
      valueNoun: 'admissions',
    };

  const detailParas = es
    ? [
      `Consultado el ${consulted}. NHSN puede corregir las semanas después de publicarlas. La semana más reciente es la que más puede cambiar.`,
      `Admisiones: ${data.admissions.datasetName}. Identificador ${data.admissions.datasetId}. Jurisdicción PR. Cada cifra es el total de nuevas admisiones hospitalarias de pacientes con gripe confirmada durante la semana de domingo a sábado. No es una cifra de Estados Unidos.`,
      `Campos: ${data.admissions.fields.admissions} (admisiones), ${data.admissions.fields.hospitalsReporting} (hospitales que reportan), ${data.admissions.fields.percentReporting} (porcentaje de hospitales).`,
      `La serie empieza la semana que termina el ${longDate(data.admissions.seriesStart, lang)}. Una semana se marca incompleta cuando reporta menos del ${threshold}% de los hospitales. En Puerto Rico, lo habitual en este archivo es cerca de la mitad. La semana incompleta va en gris, con línea punteada, y no entra en el pico ni en la última semana completa.`,
      missing.length
        ? `El CDC no publicó cuántos hospitales reportaron en estas semanas: ${listAnd(missing.map((week) => longDate(week.weekEnding, lang)), lang)}. Esas semanas siguen en la línea continua.`
        : '',
      `Vacunación: ${data.vaccination.datasetName}. Identificador ${data.vaccination.datasetId}. Geografía ${data.vaccination.geography}. Vacuna: ${data.vaccination.vaccine}.`,
      'Usamos el estimado de mayo (mes 5), que es el cierre de temporada en FluVaxView. Los meses de otoño e invierno son acumulados a mitad de temporada y no son el cierre.',
      'Las cifras salen de NIS-Flu y BRFSS. El intervalo es del 95%. Una muestra más pequeña deja un intervalo más ancho.',
      renamedSentence,
      previousOlder?.unreliable
        ? 'El símbolo ‡ viaja con el intervalo cuando el CDC lo publica. Aquí el rango es tan ancho que el estimado no se puede leer como un número firme.'
        : '',
    ].filter(Boolean)
    : [
      `Consulted ${consulted}. NHSN can revise weeks after publication. The most recent week is the one most likely to change.`,
      `Admissions: ${data.admissions.datasetName}. Identifier ${data.admissions.datasetId}. Jurisdiction PR. Each figure is the total of new hospital admissions of patients with confirmed flu during the Sunday-to-Saturday week. It is not a United States figure.`,
      `Fields: ${data.admissions.fields.admissions} (admissions), ${data.admissions.fields.hospitalsReporting} (hospitals reporting), ${data.admissions.fields.percentReporting} (percent of hospitals).`,
      `The series starts the week ending ${longDate(data.admissions.seriesStart, lang)}. A week is marked incomplete when fewer than ${threshold}% of hospitals reported. In Puerto Rico, the usual share in this file is about half. The incomplete week is gray, dashed, and left out of the peak and the latest complete week.`,
      missing.length
        ? `CDC did not publish how many hospitals reported for these weeks: ${listAnd(missing.map((week) => longDate(week.weekEnding, lang)), lang)}. Those weeks stay on the solid line.`
        : '',
      `Vaccination: ${data.vaccination.datasetName}. Identifier ${data.vaccination.datasetId}. Geography ${data.vaccination.geography}. Vaccine: ${data.vaccination.vaccine}.`,
      'We use the May estimate (month 5), the end of the season in FluVaxView. Fall and winter months are mid-season totals, not the season close.',
      'The figures come from NIS-Flu and BRFSS. The interval is 95%. A smaller sample leaves a wider interval.',
      renamedSentence,
      previousOlder?.unreliable
        ? 'The ‡ mark travels with the interval when CDC publishes it. Here the range is so wide that the estimate cannot be read as a firm number.'
        : '',
    ].filter(Boolean);

  const links = [
    { href: data.admissions.datasetUrl, label: es ? 'Conjunto NHSN en data.cdc.gov' : 'NHSN dataset on data.cdc.gov' },
    { href: data.vaccination.datasetUrl, label: es ? 'Conjunto FluVaxView en data.cdc.gov' : 'FluVaxView dataset on data.cdc.gov' },
    { href: data.vaccination.infoUrl, label: es ? 'FluVaxView en el CDC' : 'FluVaxView at CDC' },
    { href: GUIDANCE_URL, label: copy.familyLink },
  ];

  const riseWeek = weeks.find((week) => week.weekEnding === RISE_WEEK && !week.lowReporting) || null;
  const peakLines = peak
    ? (es
      ? [`Pico: ${peak.admissions} admisiones`, `semana del ${shortDate(peak.weekEnding, lang)}`]
      : [`Peak: ${peak.admissions} admissions`, `week of ${shortDate(peak.weekEnding, lang)}`])
    : [];
  const riseText = riseWeek
    ? (es
      ? `Subida: ${shortDate(riseWeek.weekEnding, lang)}, ${riseWeek.admissions}`
      : `Rise: ${shortDate(riseWeek.weekEnding, lang)}, ${riseWeek.admissions}`)
    : '';
  const vaxNotes = [
    copy.vaxIntro,
    copy.vaxMay,
    copy.vaxLatest,
    previousSentence,
    copy.vaxYounger,
    renamedSentence,
  ].filter(Boolean);

  const glance = [];
  if (peak) {
    glance.push({
      key: 'peak',
      value: String(peak.admissions),
      label: copy.peakLabel,
      note: `${es ? 'Semana que terminó el' : 'Week ending'} ${longDate(peak.weekEnding, lang)}. ${hospitalLine(peak, lang)}.`,
      peak: true,
    });
  }
  if (latest) {
    glance.push({
      key: 'latest',
      value: String(latest.admissions),
      label: copy.latestLabel,
      note: `${es ? 'Semana que terminó el' : 'Week ending'} ${longDate(latest.weekEnding, lang)}. ${hospitalLine(latest, lang)}.`,
      peak: false,
    });
  }
  if (latestOlder) {
    glance.push({
      key: 'vax',
      value: `${oneDecimal(latestOlder.estimate)}%`,
      label: copy.vaxLabel,
      note: es
        ? `Puerto Rico, temporada ${latestOlder.season}.`
        : `Puerto Rico, ${latestOlder.season} season.`,
      peak: false,
    });
  }

  return {
    copy,
    glance,
    weeks,
    peak,
    latest,
    chartRows: toChartRows(weeks),
    vaxChart: toVaxChart(vaxRows),
    vaxRows,
    peakIndex: peak ? weeks.findIndex((week) => week.weekEnding === peak.weekEnding) : 0,
    peakText: peakLines.join(', '),
    peakLines,
    rise: riseWeek,
    riseText,
    vaxNotes,
    guidanceUrl: GUIDANCE_URL,
    detailParas,
    links,
    previousSentence,
    describe(week) {
      if (!week) return null;
      return {
        flag: week.lowReporting ? copy.flag : '',
        date: es
          ? `Semana que terminó el ${longDate(week.weekEnding, lang)}`
          : `Week ending ${longDate(week.weekEnding, lang)}`,
        value: `${week.admissions} ${copy.valueNoun}`,
        meta: hospitalLine(week, lang),
      };
    },
    tableRows: weeks.map((week) => ({
      key: week.weekEnding,
      cells: [
        longDate(week.weekEnding, lang),
        String(week.admissions),
        week.hospitalsReporting == null ? '' : String(week.hospitalsReporting),
        week.percentReporting == null ? '' : `${week.percentReporting.toFixed(2)}%`,
        weekNote(week, lang),
      ],
    })),
    vaxTableRows: [...vaxRows].sort((a, b) => a.season.localeCompare(b.season) || a.ageKey.localeCompare(b.ageKey)).map((row) => ({
      key: `${row.season}-${row.ageKey}`,
      cells: [
        row.season,
        row.sourceDimension,
        `${oneDecimal(row.estimate)}%${row.unreliable ? ' ‡' : ''}`,
        `${oneDecimal(row.ciLow)}% a ${oneDecimal(row.ciHigh)}%`.replace(
          ' a ',
          es ? ' a ' : ' to ',
        ),
        row.sampleSize == null ? '' : String(row.sampleSize),
      ],
    })),
  };
}
