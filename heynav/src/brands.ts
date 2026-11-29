/**
 * Chains a driver recognises by their logo: name fragments as they appear on the map
 * (Hebrew and English), the kinds of place they apply to, and the chain's website,
 * whose icon is the logo shown (fetched by the Worker, see /api/logo). Every entry's logo was checked
 * by eye; chains whose site has no usable icon (or shows someone else's) are left out, so their
 * places keep the category badge instead of a wrong logo.
 */
export interface Brand { id: string; keys: string[]; cls: string[]; d: string; logo?: string /* a logo address taken from the chain's own site */ }

const FUEL = ['fuel'];
const FOOD = ['cafe', 'bakery', 'ice_cream', 'restaurant', 'fast_food'];
const SHOP = ['grocery', 'shop', 'convenience', 'supermarket'];
const PHARM = ['pharmacy', 'chemist', 'shop'];
const BANK = ['bank', 'atm'];
const HEALTH = ['hospital', 'doctors', 'clinic'];
const HOTEL = ['lodging'];
const MALL = ['shop', 'department_store', 'mall'];
const PARK = ['parking'];

export const BRANDS: Brand[] = [
  // fuel and convenience
  { id: 'paz', keys: ['פז', 'Paz', 'PAZ'], cls: FUEL, d: 'paz.co.il' },
  { id: 'delek', keys: ['דלק', 'Delek', 'DELEK'], cls: FUEL, d: 'delek.co.il' },
  { id: 'sonol', keys: ['סונול', 'Sonol', 'SONOL'], cls: FUEL, d: 'sonol.co.il' },
  { id: 'doralon', keys: ['דור אלון', 'Dor Alon', 'אלון'], cls: FUEL, d: 'doralon.co.il' },
  { id: 'shell', keys: ['Shell'], cls: FUEL, d: 'shell.com' },
  { id: 'bp', keys: ['BP'], cls: FUEL, d: 'bp.com' },
  { id: 'gulf', keys: ['Gulf'], cls: FUEL, d: 'gulfoil.com' },
  { id: 'lukoil', keys: ['Lukoil', 'LUKOIL'], cls: FUEL, d: 'lukoil.com' },
  { id: 'rompetrol', keys: ['Rompetrol'], cls: FUEL, d: 'rompetrol.com' },
  { id: 'yellow', keys: ['יילו', 'Yellow'], cls: SHOP, d: 'yellow.co.il' },
  { id: 'alonit', keys: ['אלונית', 'Alonit'], cls: SHOP, d: 'doralon.co.il' },
  { id: 'sevenEleven', keys: ['7-Eleven', '7 Eleven', 'סבן אילבן', '7-11'], cls: SHOP, d: '7-eleven.com' },
  { id: 'ten', keys: ['טן ', 'TEN', 'Ten '], cls: FUEL, d: 'ten.co.il' },
  // EV charging
  { id: 'evedge', keys: ['EV Edge', 'אי.וי אדג'], cls: FUEL, d: 'ev-edge.co.il' },
  { id: 'gnrgy', keys: ['גנרג', 'Gnrgy', 'GNRGY'], cls: FUEL, d: 'gnrgy.com' },
  { id: 'tesla', keys: ['Tesla', 'טסלה'], cls: FUEL, d: 'tesla.com' },
  { id: 'afcon', keys: ['אפקון', 'Afcon'], cls: FUEL, d: 'afconev.co.il' },
  // coffee, bakeries, ice cream
  { id: 'aroma', keys: ['ארומה', 'Aroma', 'AROMA'], cls: FOOD, d: 'aroma.co.il' },
  { id: 'cafejoe', keys: ["קפה ג'ו", 'קפה ג׳ו', 'Cafe Joe', 'Café Joe'], cls: FOOD, d: 'cafejoe.co.il' },
  { id: 'greg', keys: ['גרג', 'Greg'], cls: FOOD, d: 'cafegreg.co.il' },
  { id: 'cofix', keys: ['קופיקס', 'Cofix', 'COFIX'], cls: FOOD, d: 'cofix.co.il' },
  { id: 'hillel', keys: ['קפה הלל', 'Cafe Hillel'], cls: FOOD, d: 'cafehillel.co.il' },
  { id: 'maxbrenner', keys: ['מקס ברנר', 'Max Brenner'], cls: FOOD, d: 'maxbrenner.co.il' },
  { id: 'burgerim', keys: ['בורגרים', 'Burgerim'], cls: FOOD, d: 'burgerim.co.il' },
  { id: 'moses', keys: ['מוזס', 'Moses'], cls: FOOD, d: 'mosesrest.co.il' },
  { id: 'benedict', keys: ['בנדיקט', 'Benedict'], cls: FOOD, d: 'benedict.co.il' },
  { id: 'shipudei', keys: ['שיפודי התקווה', 'Shipudei Hatikva'], cls: FOOD, d: 'shipudey-hatikva.co.il' },
  { id: 'humuseliyahu', keys: ['חומוס אליהו', 'Humus Eliyahu'], cls: FOOD, d: 'humuseliyahu.co.il' },
  { id: 'cafecafe', keys: ['קפה קפה', 'Cafe Cafe', 'Café Café'], cls: FOOD, d: 'cafecafe.co.il' },
  { id: 'landwer', keys: ['לנדוור', 'Landwer'], cls: FOOD, d: 'landwer.co.il' },
  { id: 'arcaffe', keys: ['ארקפה', 'Arcaffe'], cls: FOOD, d: 'arcaffe.co.il' },
  { id: 'neto', keys: ['קפה נטו', 'Cafe Neto', 'Café Neto'], cls: FOOD, d: 'cafeneto.co.il' },
  { id: 'ilans', keys: ['אילנס', "Ilan's", 'Ilans'], cls: FOOD, d: 'ilans.co.il' },
  { id: 'roladin', keys: ['רולדין', 'Roladin'], cls: FOOD, d: 'roladin.co.il' },
  { id: 'lehamim', keys: ['לחמים', 'Lehamim'], cls: FOOD, d: 'lehamim.co.il' },
  { id: 'vaniglia', keys: ['וניליה', 'Vaniglia'], cls: FOOD, d: 'vaniglia.co.il' },
  { id: 'rebar', keys: ['ריבר', 'Re-Bar', 'Rebar'], cls: FOOD, d: 'rebar.co.il' },
  { id: 'starbucks', keys: ['Starbucks'], cls: FOOD, d: 'starbucks.com' },
  { id: 'costa', keys: ['Costa Coffee'], cls: FOOD, d: 'costa.co.uk' },
  // restaurants and fast food
  { id: 'mcdonalds', keys: ['מקדונלד', 'McDonald'], cls: FOOD, d: 'mcdonalds.co.il' },
  { id: 'burgerking', keys: ['בורגר קינג', 'Burger King'], cls: FOOD, d: 'burgerking.co.il' },
  { id: 'kfc', keys: ['KFC'], cls: FOOD, d: 'kfc.co.il' },
  { id: 'dominos', keys: ['דומינו', 'Domino'], cls: FOOD, d: 'dominos.co.il' },
  { id: 'pizzahut', keys: ['פיצה האט', 'Pizza Hut'], cls: FOOD, d: 'pizzahut.co.il' },
  { id: 'papajohns', keys: ["פאפא ג'ונס", 'פאפא ג׳ונס', "Papa John"], cls: FOOD, d: 'papajohns.co.il' },
  { id: 'burgersbar', keys: ['בורגרס בר', 'Burgers Bar'], cls: FOOD, d: 'burgersbar.co.il' },
  { id: 'japanika', keys: ["ג'פניקה", 'ג׳פניקה', 'Japanika'], cls: FOOD, d: 'japanika.net' },
  { id: 'subway', keys: ['Subway', 'סאבוויי'], cls: FOOD, d: 'subway.com' },
  // supermarkets and shops
  { id: 'yochananof', keys: ['יוחננוף', 'Yochananof'], cls: SHOP, d: 'yochananof.co.il' },
  { id: 'superyuda', keys: ['סופר יודה', 'Super Yuda'], cls: SHOP, d: 'superyuda.co.il' },
  { id: 'shufersal', keys: ['שופרסל', 'Shufersal'], cls: SHOP, d: 'shufersal.co.il' },
  { id: 'ramilevy', keys: ['רמי לוי', 'Rami Levy'], cls: SHOP, d: 'rami-levy.co.il' },
  { id: 'victory', keys: ['ויקטורי', 'Victory'], cls: SHOP, d: 'victory.co.il' },
  { id: 'tivtaam', keys: ['טיב טעם', 'Tiv Taam'], cls: SHOP, d: 'tivtaam.co.il' },
  { id: 'ampm', keys: ['AM:PM', 'am:pm', 'AMPM'], cls: SHOP, d: 'ampm.co.il' },
  { id: 'osherad', keys: ['אושר עד', 'Osher Ad'], cls: SHOP, d: 'osherad.co.il' },
  { id: 'carrefour', keys: ['קרפור', 'Carrefour', 'יינות ביתן', 'Yeinot Bitan'], cls: SHOP, d: 'carrefour.co.il' },
  { id: 'megaair', keys: ['מגה בעיר', 'Mega Bair'], cls: SHOP, d: 'mega.co.il' },
  { id: 'machsanei', keys: ['מחסני השוק', 'Machsanei Hashuk'], cls: SHOP, d: 'mck.co.il' },
  { id: 'keshet', keys: ['קשת טעמים', 'Keshet Teamim'], cls: SHOP, d: 'keshet-teamim.co.il' },
  { id: 'freshmarket', keys: ['פרש מרקט', 'Fresh Market'], cls: SHOP, d: 'freshmarket.co.il' },
  { id: 'zolstock', keys: ['זול סטוק', 'Zol Stock'], cls: SHOP, d: 'zolstock.co.il' },
  { id: 'lidl', keys: ['Lidl', 'LIDL'], cls: SHOP, d: 'lidl.com' },
  { id: 'spar', keys: ['SPAR', 'Spar'], cls: SHOP, d: 'spar-international.com' },
  { id: 'aldi', keys: ['ALDI', 'Aldi'], cls: SHOP, d: 'aldi.us' },
  { id: 'sas', keys: ['SAS'], cls: SHOP, d: 'sas.am' },
  // pharmacies
  { id: 'superpharm', keys: ['סופר-פארם', 'סופר פארם', 'Super-Pharm', 'Super Pharm'], cls: PHARM, d: 'super-pharm.co.il' },
  { id: 'goodpharm', keys: ['גוד פארם', 'Good Pharm'], cls: PHARM, d: 'goodpharm.co.il' },
  { id: 'newpharm', keys: ['ניו פארם', 'New Pharm'], cls: PHARM, d: 'newpharm.co.il' },
  { id: 'be', keys: ['BE ', 'בי פארם', 'Be Pharm'], cls: PHARM, d: 'shufersal.co.il' },
  // banks (and their ATMs)
  { id: 'leumi', keys: ['בנק לאומי', 'Leumi'], cls: BANK, d: 'leumi.co.il' },
  { id: 'hapoalim', keys: ['הפועלים', 'Hapoalim'], cls: BANK, d: 'bankhapoalim.co.il' },
  { id: 'discount', keys: ['דיסקונט', 'Discount'], cls: BANK, d: 'discountbank.co.il' },
  { id: 'mizrahi', keys: ['מזרחי', 'Mizrahi'], cls: BANK, d: 'mizrahi-tefahot.co.il' },
  { id: 'fibi', keys: ['הבינלאומי', 'First International'], cls: BANK, d: 'fibi.co.il' },
  { id: 'mercantile', keys: ['מרכנתיל', 'Mercantile'], cls: BANK, d: 'mercantile.co.il' },
  { id: 'yahav', keys: ['יהב', 'Yahav'], cls: BANK, d: 'bank-yahav.co.il' },
  { id: 'massad', keys: ['בנק מסד', 'Massad'], cls: BANK, d: 'bankmassad.co.il' },
  { id: 'jerusalem', keys: ['בנק ירושלים', 'Bank of Jerusalem'], cls: BANK, d: 'bankjerusalem.co.il' },
  { id: 'postbank', keys: ['בנק הדואר', 'Postal Bank', 'דואר ישראל'], cls: BANK, d: 'israelpost.co.il' },
  { id: 'leumi2', keys: ['לאומי'], cls: BANK, d: 'leumi.co.il' },
  { id: 'ameria', keys: ['Ameriabank', 'Ameria'], cls: BANK, d: 'ameriabank.am' },
  { id: 'acba', keys: ['ACBA'], cls: BANK, d: 'acba.am' },
  { id: 'ardshin', keys: ['Ardshinbank', 'Ardshin'], cls: BANK, d: 'ardshinbank.am' },
  { id: 'inecobank', keys: ['Inecobank', 'Ineco'], cls: BANK, d: 'inecobank.am' },
  { id: 'evocabank', keys: ['Evocabank', 'Evoca'], cls: BANK, d: 'evoca.am' },
  { id: 'idbank', keys: ['IDBank', 'ID Bank'], cls: BANK, d: 'idbank.am' },
  // health funds (clinics) and hospitals
  { id: 'clalit', keys: ['כללית', 'Clalit', 'סורוקה', 'Soroka', 'בילינסון', 'Beilinson'], cls: HEALTH, d: 'clalit.co.il' },
  { id: 'mda', keys: ['מגן דוד אדום', 'מד"א', 'Magen David Adom'], cls: HEALTH, d: 'mdais.org' },
  { id: 'maccabi', keys: ['מכבי', 'Maccabi'], cls: HEALTH, d: 'maccabi4u.co.il' },
  { id: 'meuhedet', keys: ['מאוחדת', 'Meuhedet'], cls: HEALTH, d: 'meuhedet.co.il' },
  { id: 'leumit', keys: ['לאומית', 'Leumit'], cls: HEALTH, d: 'leumit.co.il' },
  { id: 'terem', keys: ['טרם', 'Terem'], cls: HEALTH, d: 'terem.com' },
  { id: 'ichilov', keys: ['איכילוב', 'Ichilov', 'סוראסקי'], cls: HEALTH, d: 'tasmc.org.il' },
  { id: 'sheba', keys: ['שיבא', 'Sheba', 'תל השומר'], cls: HEALTH, d: 'shebaonline.org' },
  { id: 'hadassah', keys: ['הדסה', 'Hadassah'], cls: HEALTH, d: 'hadassah.org.il' },
  { id: 'rambam', keys: ['רמב"ם', 'רמב״ם', 'Rambam'], cls: HEALTH, d: 'rambam.org.il' },
  { id: 'assuta', keys: ['אסותא', 'Assuta'], cls: HEALTH, d: 'assuta.co.il' },
  // hotels
  { id: 'leonardo', keys: ['לאונרדו', 'Leonardo'], cls: HOTEL, d: 'leonardo-hotels.co.il' },
  { id: 'herods', keys: ['הרודס', 'Herods'], cls: HOTEL, d: 'herodshotels.com' },
  { id: 'isrotel', keys: ['ישרוטל', 'Isrotel'], cls: HOTEL, d: 'isrotel.com' },
  { id: 'danhotels', keys: ['מלון דן', 'Dan Hotel', 'Dan Panorama', 'Dan Tel Aviv', 'Dan Eilat', 'דן פנורמה'], cls: HOTEL, d: 'danhotels.com' },
  { id: 'brown', keys: ['Brown', 'בראון'], cls: HOTEL, d: 'brownhotels.com' },
  { id: 'atlas', keys: ['אטלס', 'Atlas'], cls: HOTEL, d: 'atlas.co.il' },
  { id: 'prima', keys: ['פרימה', 'Prima'], cls: HOTEL, d: 'prima-hotels-israel.com' },
  { id: 'astral', keys: ['אסטרל', 'Astral'], cls: HOTEL, d: 'astralhotels.co.il' },
  { id: 'hilton', keys: ['הילטון', 'Hilton'], cls: HOTEL, d: 'hilton.com' },
  { id: 'marriott', keys: ['מריוט', 'Marriott', 'Sheraton', 'שרתון', 'Ritz', 'Westin', 'Renaissance', 'Courtyard'], cls: HOTEL, d: 'marriott.com' },
  { id: 'ihg', keys: ['Crowne Plaza', 'קראון פלאזה', 'Holiday Inn', 'הולידיי אין', 'InterContinental', 'אינטרקונטיננטל', 'Indigo'], cls: HOTEL, d: 'ihg.com' },
  { id: 'accor', keys: ['Ibis', 'ibis', 'Novotel', 'נובוטל', 'Mercure', 'Sofitel', 'Pullman'], cls: HOTEL, d: 'all.accor.com' },
  { id: 'radisson', keys: ['Radisson', 'רדיסון'], cls: HOTEL, d: 'radissonhotels.com' },
  { id: 'bestwestern', keys: ['Best Western'], cls: HOTEL, d: 'bestwestern.com' },
  // malls and department stores
  { id: 'azrieli', keys: ['עזריאלי', 'Azrieli'], cls: MALL, d: 'azrieli.com' },
  { id: 'grandcanyon', keys: ['גרנד קניון', 'Grand Canyon', 'Grand Kenyon'], cls: MALL, d: 'grandcanyon.co.il' },
  { id: 'big', keys: ['ביג ', 'BIG'], cls: MALL, d: 'big.co.il' },
  { id: 'ofer', keys: ['קניון עופר', 'Ofer'], cls: MALL, d: 'ofer.co.il' },
  { id: 'hamashbir', keys: ['המשביר', 'Hamashbir'], cls: MALL, d: 'mashbir.co.il' },
  { id: 'ikea', keys: ['איקאה', 'IKEA'], cls: MALL, d: 'ikea.co.il' },
  // parking
  { id: 'ahuzot', keys: ['אחוזות החוף', 'אחוזת החוף', 'Ahuzot'], cls: PARK, d: 'ahuzot.co.il' },
  { id: 'centralpark', keys: ['סנטרל פארק', 'Central Park'], cls: PARK, d: 'centralpark.co.il' },
];

/** The chain a place belongs to, from its name and map class (or null). */
export function brandOf(name: string, cls: string): Brand | null {
  if (!name) return null;
  for (const b of BRANDS) if (b.cls.includes(cls) && b.keys.some((k) => name.includes(k))) return b;
  return null;
}

/** A plain host name, no scheme or path (what /api/logo accepts). */
export const validHost = (h: string | null): h is string => !!h && h.length <= 80 && /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(h);
