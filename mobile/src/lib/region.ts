/** Time zones that point to one supported currency. The phone's language does not: many phones here are set to US English. */
const ZONES: [RegExp, string][] = [
  [/^Asia\/Karachi$/, 'PKR'],
  [/^Asia\/Dubai$/, 'AED'],
  [/^Asia\/Riyadh$/, 'SAR'],
  [/^Asia\/Qatar$/, 'QAR'],
  [/^Asia\/(Kolkata|Calcutta)$/, 'INR'],
  [/^Asia\/Dhaka$/, 'BDT'],
  [/^(Europe|Asia)\/Istanbul$/, 'TRY'],
  [/^Europe\/(London|Belfast)$/, 'GBP'],
  [
    /^Europe\/(Amsterdam|Athens|Berlin|Bratislava|Brussels|Dublin|Helsinki|Lisbon|Ljubljana|Luxembourg|Madrid|Malta|Paris|Riga|Rome|Tallinn|Vienna|Vilnius|Zagreb)$/,
    'EUR',
  ],
  [
    /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns)$/,
    'CAD',
  ],
  [/^Australia\//, 'AUD'],
];

/** Best guess at the user's currency from the phone's time zone. US dollar when nothing fits. */
export function guessCurrency(
  timeZone: string | undefined = Intl.DateTimeFormat().resolvedOptions()
    .timeZone,
): string {
  return ZONES.find(([zone]) => zone.test(timeZone ?? ''))?.[1] ?? 'USD';
}
