// Getu (2026), sections 2.3 and 3.1, Table 4. The four Landsat classifications
// use one study boundary supplied by Bahir Dar University's Geospatial Center.
// Keep these in hectares as published. The author gives only four observations.
export const observations = [
  { year: 1984, ha: 243.94 },
  { year: 1994, ha: 357.56 },
  { year: 2009, ha: 1768.09 },
  { year: 2019, ha: 2529.98 },
] as const

type Evidence = Readonly<{ en: string; am: string; credit: string; url: string }>

export const study = {
  title: 'Spatio-temporal analysis of urban growth and heat island effects in Bahir Dar, Ethiopia',
  credit: 'Kenu Getu (2026) · Discover Applied Sciences · Table 4',
  url: 'https://link.springer.com/article/10.1007/s42452-026-08485-5',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  en: 'These Landsat estimates cover the same area in and around Bahir Dar, including roads and buildings. The annual rate summarizes the change between two images and cannot predict future growth.',
  am: 'የላንድሳት ግምቶች በባሕር ዳርና አካባቢዋ በተመሳሳይ ወሰን ውስጥ ያሉ መንገዶችንና ሕንፃዎችን ያካትታሉ። ዓመታዊ የዕድገት ምጣኔው በሁለቱ ምስሎች መካከል የታየውን ለውጥ ብቻ ያሳያል።',
} as const

/** Percent outputs are in percent units. Only compare two actual image years. */
export function compareYears(from: number, to: number) {
  const first = observations.find(point => point.year === from)
  const last = observations.find(point => point.year === to)
  if (!first || !last || to <= from) throw new RangeError('Choose two observed years in increasing order.')
  const years = to - from
  const factor = last.ha / first.ha
  return {
    years,
    changeHa: Math.round((last.ha - first.ha) * 100) / 100,
    changePct: (factor - 1) * 100,
    annualPct: (factor ** (1 / years) - 1) * 100,
    factor,
  }
}

export const facts = {
  town: {
    en: 'In the 1940s and 1950s, Ethiopia chose Bahir Dar as a regional trade and development center for the Lake Tana and Blue Nile basin.',
    am: 'እ.ኤ.አ. በ1940ዎቹና በ1950ዎቹ ኢትዮጵያ ባሕር ዳርን ለጣና ሐይቅና ለዓባይ ተፋሰስ የንግድና የልማት ማዕከል እንድትሆን መረጠች።',
    credit: 'Seltene Seyoum · Ethiopian Journal of Development Research',
    url: 'https://ejol.aau.edu.et/index.php/EJDR/article/view/3589',
  },
  market: {
    en: 'At Bahir Dar’s market, you can buy a clay coffee pot, pick out handwoven cloth and catch up on the news.',
    am: 'በባሕር ዳር ገበያ የሸክላ ጀበና መግዛት፣ በእጅ የተሸመነ ጨርቅ መምረጥና የሰፈሩን ወሬ መስማት ይቻላል።',
    credit: 'Lake Tana Biosphere Reserve · Bahir Dar',
    url: 'https://www.laketana-biosphere.com/visit/bahir-dar/',
  },
  church: {
    en: 'Many churches around Lake Tana have a circular plan. Two passages surround a central sanctuary, often decorated with paintings on its outer walls.',
    am: 'በጣና ሐይቅ ዙሪያ ያሉ በርካታ አብያተ ክርስቲያናት ክብ ቅርጽ አላቸው። በመሃል ያለውን መቅደስ ሁለት መተላለፊያዎች ይከቡታል፤ የመቅደሱም ውጫዊ ግድግዳዎች ብዙውን ጊዜ በሥዕሎች ያጌጡ ናቸው።',
    credit: 'UNESCO World Heritage Centre · Lake Tana',
    url: 'https://whc.unesco.org/en/activities/157/',
  },
  boat: {
    en: 'Weyto boat builders bind bundles of papyrus around a eucalyptus keel to make a tankwa. A skilled builder can finish one in a day.',
    am: 'የወይጦ ባለሙያዎች የደንገል እስሮችን በባሕር ዛፍ እንጨት ዙሪያ በማሰር ታንኳ ይሠራሉ። የተካነ ባለሙያ አንድ ታንኳ በአንድ ቀን ሊሠራ ይችላል።',
    credit: 'Lake Tana Biosphere Reserve · Handicrafts',
    url: 'https://www.laketana-biosphere.com/explore/living-sustainably/handicrafts/',
  },
} as const satisfies Record<string, Evidence>
