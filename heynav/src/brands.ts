/**
 * Chains a driver recognises by their logo: name fragments as they appear on the map
 * (Hebrew and English), the kinds of place they apply to, and the chain's website,
 * whose icon is the logo shown (fetched by the Worker, see /api/logo).
 */
export interface Brand { id: string; keys: string[]; cls: string[]; d: string }

const FUEL = ['fuel'];
const FOOD = ['cafe', 'bakery', 'ice_cream', 'restaurant', 'fast_food'];
const SHOP = ['grocery', 'shop', 'convenience', 'supermarket'];
const PHARM = ['pharmacy', 'chemist', 'shop'];
const BANK = ['bank', 'atm'];
const HEALTH = ['hospital', 'doctors', 'clinic'];

export const BRANDS: Brand[] = [
  // fuel
  { id: 'paz', keys: ['פז', 'Paz', 'PAZ'], cls: FUEL, d: 'paz.co.il' },
  { id: 'delek', keys: ['דלק', 'Delek', 'DELEK'], cls: FUEL, d: 'delek.co.il' },
  { id: 'sonol', keys: ['סונול', 'Sonol', 'SONOL'], cls: FUEL, d: 'sonol.co.il' },
  { id: 'doralon', keys: ['דור אלון', 'Dor Alon', 'אלון'], cls: FUEL, d: 'doralon.co.il' },
  { id: 'ten', keys: ['טן', 'TEN', 'Ten '], cls: FUEL, d: 'ten-fuel.co.il' },
  // coffee and food
  { id: 'aroma', keys: ['ארומה', 'Aroma', 'AROMA'], cls: FOOD, d: 'aroma.co.il' },
  { id: 'cafecafe', keys: ['קפה קפה', 'Cafe Cafe', 'Café Café'], cls: FOOD, d: 'cafecafe.co.il' },
  { id: 'cafejoe', keys: ["קפה ג'ו", 'קפה ג׳ו', 'Cafe Joe', 'Café Joe'], cls: FOOD, d: 'cafejoe.co.il' },
  { id: 'greg', keys: ['גרג', 'Greg'], cls: FOOD, d: 'cafegreg.co.il' },
  { id: 'landwer', keys: ['לנדוור', 'Landwer'], cls: FOOD, d: 'landwer.co.il' },
  { id: 'cofix', keys: ['קופיקס', 'Cofix', 'COFIX'], cls: FOOD, d: 'cofix.co.il' },
  { id: 'roladin', keys: ['רולדין', 'Roladin'], cls: FOOD, d: 'roladin.co.il' },
  { id: 'mcdonalds', keys: ["מקדונלד", 'McDonald'], cls: FOOD, d: 'mcdonalds.co.il' },
  { id: 'burgerking', keys: ['בורגר קינג', 'Burger King'], cls: FOOD, d: 'burgerking.co.il' },
  { id: 'kfc', keys: ['KFC'], cls: FOOD, d: 'kfc.co.il' },
  { id: 'dominos', keys: ['דומינו', "Domino"], cls: FOOD, d: 'dominos.co.il' },
  { id: 'pizzahut', keys: ['פיצה האט', 'Pizza Hut'], cls: FOOD, d: 'pizzahut.co.il' },
  { id: 'burgerim', keys: ['בורגרים', 'Burgerim'], cls: FOOD, d: 'burgerim.co.il' },
  { id: 'japanika', keys: ["ג'פניקה", 'ג׳פניקה', 'Japanika'], cls: FOOD, d: 'japanika.net' },
  // groceries
  { id: 'shufersal', keys: ['שופרסל', 'Shufersal'], cls: SHOP, d: 'shufersal.co.il' },
  { id: 'ramilevy', keys: ['רמי לוי', 'Rami Levy'], cls: SHOP, d: 'rami-levy.co.il' },
  { id: 'victory', keys: ['ויקטורי', 'Victory'], cls: SHOP, d: 'victoryonline.co.il' },
  { id: 'yochananof', keys: ['יוחננוף', 'Yochananof'], cls: SHOP, d: 'yochananof.co.il' },
  { id: 'tivtaam', keys: ['טיב טעם', 'Tiv Taam'], cls: SHOP, d: 'tivtaam.co.il' },
  { id: 'ampm', keys: ['AM:PM', 'am:pm', 'AMPM'], cls: SHOP, d: 'ampm.co.il' },
  { id: 'osherad', keys: ['אושר עד', 'Osher Ad'], cls: SHOP, d: 'osherad.co.il' },
  { id: 'hazihinam', keys: ['חצי חינם', 'Hatzi Hinam'], cls: SHOP, d: 'hazi-hinam.co.il' },
  { id: 'ybitan', keys: ['יינות ביתן', 'Yeinot Bitan'], cls: SHOP, d: 'ybitan.co.il' },
  // pharmacies
  { id: 'superpharm', keys: ['סופר-פארם', 'סופר פארם', 'Super-Pharm', 'Super Pharm'], cls: PHARM, d: 'super-pharm.co.il' },
  // banks (and their ATMs)
  { id: 'leumi', keys: ['בנק לאומי', 'לאומי', 'Leumi'], cls: BANK, d: 'leumi.co.il' },
  { id: 'hapoalim', keys: ['הפועלים', 'Hapoalim'], cls: BANK, d: 'bankhapoalim.co.il' },
  { id: 'discount', keys: ['דיסקונט', 'Discount'], cls: BANK, d: 'discountbank.co.il' },
  { id: 'mizrahi', keys: ['מזרחי', 'Mizrahi'], cls: BANK, d: 'mizrahi-tefahot.co.il' },
  { id: 'fibi', keys: ['הבינלאומי', 'First International'], cls: BANK, d: 'fibi.co.il' },
  { id: 'mercantile', keys: ['מרכנתיל', 'Mercantile'], cls: BANK, d: 'mercantile.co.il' },
  { id: 'yahav', keys: ['יהב', 'Yahav'], cls: BANK, d: 'bank-yahav.co.il' },
  // health funds (clinics)
  { id: 'clalit', keys: ['כללית', 'Clalit'], cls: HEALTH, d: 'clalit.co.il' },
  { id: 'maccabi', keys: ['מכבי', 'Maccabi'], cls: HEALTH, d: 'maccabi4u.co.il' },
  { id: 'meuhedet', keys: ['מאוחדת', 'Meuhedet'], cls: HEALTH, d: 'meuhedet.co.il' },
  { id: 'leumit', keys: ['לאומית', 'Leumit'], cls: HEALTH, d: 'leumit.co.il' },
  // charging
  { id: 'tesla', keys: ['Tesla', 'טסלה'], cls: FUEL, d: 'tesla.com' },
];

/** The chain a place belongs to, from its name and map class (or null). */
export function brandOf(name: string, cls: string): Brand | null {
  if (!name) return null;
  for (const b of BRANDS) if (b.cls.includes(cls) && b.keys.some((k) => name.includes(k))) return b;
  return null;
}

/** A plain host name, no scheme or path (what /api/logo accepts). */
export const validHost = (h: string | null): h is string => !!h && h.length <= 80 && /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(h);
