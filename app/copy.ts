import type { Place } from '../scene/world'
export type Lang = 'en'|'am'
export const stops = [
  {year:1950,place:'market',en:'At the market, rural traders and lakeside families exchange grain, cloth and news.',am:'በገበያው የገጠር ነጋዴዎችና የሐይቁ ዳርቻ ነዋሪዎች እህል፣ ጨርቅና ዜና ይለዋወጣሉ።'},
  {year:1975,place:'boat',en:'Follow the jetty to a tankwa. Bundles of papyrus form the hull of this light boat.',am:'ወደ መትከያው እንሂድ። የዚህች ቀላል ታንኳ አካል የተሠራው ከደንገል እስሮች ነው።'},
  {year:2000,place:'church',en:'Look for the ring of columns around the church. Its form draws on the round sanctuaries of Lake Tana.',am:'ቤተ ክርስቲያኑን የከበቡትን ዓምዶች ይመልከቱ። ቅርጹ በጣና ዙሪያ ባሉት ክብ አብያተ ክርስቲያናት ላይ የተመሠረተ ነው።'},
  {year:2026,place:'overview',en:'Notice the paved streets and taller blocks. City data lets you measure how much land changed in satellite images.',am:'የተነጠፉትን መንገዶችና ረጃጅም ሕንፃዎችን ይመልከቱ። በከተማው መረጃ ውስጥ ለውጡን በሳተላይት ምስሎች መለካት ይችላሉ።'},
  {year:2050,place:'future',en:'Two designs, the same floor space. Build taller or use more land. Which keeps more of the shore green?',am:'ሁለት ንድፎች ተመሳሳይ የወለል ስፋት አላቸው። ወደ ላይ ወይስ ወደ ጎን መገንባት የበለጠ አረንጓዴ ቦታ ይተዋል?'}
] as const

export const places:Record<Place,Record<Lang,string>>={
  church:{en:'Round church',am:'ክብ ቤተ ክርስቲያን'},
  market:{en:'Lakeside market',am:'የሐይቅ ዳር ገበያ'},
  boat:{en:'Lake Tana',am:'ጣና ሐይቅ'}
}
export const eras=[
  {en:'A small market town on the shores of Lake Tana. Papyrus boats carry goods between the islands and the mainland.',am:'በጣና ሐይቅ ዳርቻ ያለች ትንሽ የገበያ ከተማ። ታንኳዎች ሸቀጦችን ከደሴቶቹ ወደ የብስ ያጓጉዛሉ።'},
  {en:'New streets reach inland from the waterfront. Look for the pitched metal roofs among the thatched houses.',am:'አዳዲስ መንገዶች ከሐይቁ ዳርቻ ወደ ውስጥ ይዘልቃሉ። በሣር ጎጆዎች መካከል ያሉትን የቆርቆሮ ጣራዎች ይመልከቱ።'},
  {en:'A growing regional capital takes shape. Ferries and market stalls share the waterfront with new shops and homes.',am:'እያደገች ያለች የክልል መዲና። በሐይቁ ዳርቻ ጀልባዎች፣ ገበያዎች፣ አዳዲስ ሱቆችና መኖሪያ ቤቶች ይታያሉ።'},
  {en:'Today’s city rises behind the palms. Explore the waterfront, then compare decades of satellite measurements.',am:'የዛሬዋ ከተማ ከዘንባባዎቹ በስተጀርባ ትታያለች። የሐይቁን ዳርቻ ያስሱ፣ ከዚያም የሳተላይት መረጃዎችን ያነጻጽሩ።'},
  {en:'An imagined shoreline. How much open land could the same number of new floors leave for trees?',am:'በምናብ የተሳለ የሐይቅ ዳርቻ። ተመሳሳይ የወለል ስፋት በመገንባት ምን ያህል መሬት ለዛፎች ማስቀረት ይቻላል?'}
]
