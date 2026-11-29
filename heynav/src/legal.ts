/**
 * Terms of use and privacy policy (/terms, /privacy). They describe what the code actually does;
 * change them whenever data handling changes. First version: to be reviewed by a lawyer.
 */
import type { Lang } from './i18n';

export const LEGAL_UPDATED = '2026-11-29';
const CONTACT = 'HeyNav.app@gmail.com';

type Doc = { title: string; intro: string; sections: [string, string[]][] };

const PRIVACY: Record<Lang, Doc> = {
  he: {
    title: 'מדיניות פרטיות',
    intro: 'HeyNav היא אפליקציית ניווט לרכב. המסמך הזה מסביר איזה מידע עובר דרכה, למה, כמה זמן הוא נשמר, ומה הזכויות שלך. העיקרון: אוספים רק מה שצריך כדי שהשירות יעבוד, ולא שומרים היסטוריית מיקום או נסיעות.',
    sections: [
      ['1. מיקום', [
        'המיקום משמש בטלפון לניווט. הוא נשלח לשרת רק כשצריך אותו: לחישוב מסלול (נקודת מוצא ויעד), לחיפוש (מיקום מקורב, כדי שתוצאות קרובות יופיעו קודם), לדיווח (המיקום של הדיווח), למגבלות מהירות לאורך המסלול, ולשיתוף נסיעה אם בחרת לשתף.',
        'אנחנו לא שומרים היסטוריית מיקום ולא היסטוריית נסיעות, גם לא בחשבון.',
      ]],
      ['2. דיווחים ומחירי דלק', [
        'דיווח (משטרה, תאונה, מפגע וכו׳) נשמר עם סוגו, מיקומו, כיוון הנסיעה והשעה, בלי שם או חשבון, ומוצג לכל הנהגים. דיווחים נמחקים אוטומטית תוך 6 שעות לכל היותר.',
        'מחיר דלק שדיווחת נשמר עם מיקום התחנה והשעה, בלי שם, עד 21 יום.',
        'אם את/ה מחובר/ת, דיווח מוסיף נקודה לחשבון. לא נשמר בחשבון איפה ומתי דיווחת.',
      ]],
      ['3. חשבון (לא חובה)', [
        'אפשר להשתמש בכל האפליקציה בלי חשבון. אם נרשמת, נשמרים: כתובת המייל, הסיסמה רק כטביעה חד-כיוונית (hash עם מלח ייחודי, לא הסיסמה עצמה), כינוי, אווטאר, נקודות, ובית, עבודה ומועדפים שבחרת לשמור.',
        'המידע נשמר עד שתמחק/י את החשבון. המחיקה נעשית באפליקציה (פרופיל ← מחיקת החשבון) ומוחקת את כל המידע הזה מיד.',
        'המייל משמש רק לשליחת קוד אישור וקוד לאיפוס סיסמה. לא נשלח דיוור או פרסום.',
      ]],
      ['4. שיתוף נסיעה', ['כששיתפת נסיעה, המיקום העדכני והיעד נשמרים כדי שמי שקיבל את הקישור יראה אותם. השיתוף נמחק 30 דקות אחרי סוף הנסיעה, ולכל היותר אחרי 4 שעות.']],
      ['5. מידע טכני', [
        'כתובת ה-IP משמשת להגבלת עומס ולמניעת ניצול לרעה (למשל הצפת מיילים). במוני ההגבלה היא נשמרת רק כטביעה חד-כיוונית (hash), לכל היותר 24 שעות.',
        'השרתים פועלים ב-Cloudflare, ששומרת יומני שרת לפי המדיניות שלה. היומנים שלנו לא כוללים סיסמאות או קודים.',
      ]],
      ['6. מה נשמר רק במכשיר', ['העדפות, יעדים אחרונים, ומועדפים (כשאין חשבון) נשמרים בדפדפן או באפליקציה בטלפון בלבד, ולא נשלחים אלינו.']],
      ['7. הרשאות באנדרואיד', [
        'מיקום: לניווט.',
        'מיקרופון: לחיפוש בקול, רק כשלוחצים על כפתור המיקרופון. זיהוי הדיבור נעשה על ידי שירות הדיבור של הטלפון או הדפדפן (לרוב של Google, ובחלק מהדפדפנים הקול נשלח לשירות שלהם). HeyNav מקבלת רק את הטקסט, לא מקליטה ולא שומרת הקלטות. אותו דבר חל גם בדפדפן.',
        'גישה להתראות (רק אם הפעלת): כדי להציג על מסך הניווט מאיזו אפליקציה הגיעה הודעה וממי. המידע מוצג בטלפון בלבד ולא נשלח לשום שרת.',
      ]],
      ['8. עוגיות ומעקב', ['יש שתי עוגיות בלבד: עוגיית החיבור לחשבון (למי שמחובר) ועוגיית שפת התצוגה (אם בחרת שפה). אין פרסומות, אין עוגיות פרסום, ואין כלי מעקב או אנליטיקס.']],
      ['9. ספקים חיצוניים', [
        'כדי לחשב מסלולים, לחפש ולהציג מפה, השרת שלנו שולח לספקים את הנקודות הנדרשות בלבד, בלי שם ובלי מייל: OSRM ו-Valhalla (מסלולים), Photon ו-Nominatim (חיפוש), Overpass (תחנות דלק ורמזורים, לפי אזור של כ-5 ק"מ ולא לפי המיקום המדויק), TomTom (תנועה, נתיבים, מגבלות מהירות, כתובות ומקומות).',
        'אריחי המפה נטענים ישירות מהדפדפן מ-OpenFreeMap, ולכן הם רואים את כתובת ה-IP שלך.',
        'מיילים נשלחים דרך Gmail של Google, שמקבלת את כתובת המייל ואת הקוד.',
        'השרתים והספקים נמצאים גם מחוץ לישראל.',
        'אנחנו לא מוכרים מידע ולא מעבירים אותו למפרסמים.',
      ]],
      ['10. אבטחה', ['סיסמאות וקודים נשמרים רק כטביעה חד-כיוונית (hash); החיבור מוצפן (HTTPS); החיבור לחשבון נעשה בעוגייה שאי אפשר לקרוא מקוד בדף; ניסיונות חוזרים נחסמים. אין מערכת חסינה לחלוטין, ואם יתגלה אירוע אבטחה שנוגע לך, נודיע לך.']],
      ['11. הזכויות שלך', ['לפי חוק הגנת הפרטיות, את/ה יכול/ה לעיין במידע שנשמר עליך, לבקש לתקן אותו או למחוק אותו. את רוב זה אפשר לעשות בעצמך בפרופיל. לכל בקשה אחרת: ' + CONTACT + '.']],
      ['12. גיל', ['החשבון מיועד לבני 16 ומעלה.']],
      ['13. שינויים', ['אם המדיניות תשתנה, נעדכן כאן את התאריך. שינוי מהותי יוצג גם באפליקציה.']],
    ],
  },
  en: {
    title: 'Privacy policy',
    intro: 'HeyNav is a car navigation app. This page explains what information passes through it, why, how long it is kept, and your rights. The principle: collect only what the service needs, and keep no location or trip history.',
    sections: [
      ['1. Location', [
        'Your location is used on the phone for navigation. It is sent to the server only when needed: to plan a route (start and destination), to search (an approximate location, so nearby results come first), for a report (where it is), for speed limits along the route, and to share a drive if you choose to.',
        'We keep no location history and no trip history, not even in an account.',
      ]],
      ['2. Reports and fuel prices', [
        'A report (police, accident, hazard…) is stored with its kind, place, heading and time, without a name or account, and shown to all drivers. Reports are deleted automatically within 6 hours at most.',
        'A fuel price you report is stored with the station\'s place and time, without a name, for up to 21 days.',
        'If you are signed in, a report adds a point to your account. Where and when you reported is not kept with the account.',
      ]],
      ['3. Account (optional)', [
        'The whole app works without an account. If you sign up we keep: your email, your password only as a one-way salted hash (never the password), nickname, avatar, points, and the home, work and favourites you choose to save.',
        'This is kept until you delete the account, in the app (Profile → Delete account), which deletes all of it at once.',
        'Your email is used only to send a confirmation code and password reset codes. No newsletters or ads.',
      ]],
      ['4. Sharing a drive', ['When you share a drive, your current position and destination are kept so people with the link can see them. The share is deleted 30 minutes after the drive ends, and after 4 hours at most.']],
      ['5. Technical information', [
        'Your IP address is used to limit load and prevent abuse (such as email flooding). In the rate counters it is kept only as a one-way hash, for 24 hours at most.',
        'The servers run on Cloudflare, which keeps server logs under its own policy. Our logs contain no passwords or codes.',
      ]],
      ['6. Kept only on your device', ['Preferences, recent destinations, and favourites (without an account) are stored in the browser or app on your phone only and are not sent to us.']],
      ['7. Android permissions', [
        'Location: for navigation.',
        'Microphone: for voice search, only when you tap the microphone button. Speech is recognised by the phone\'s or browser\'s speech service (usually Google\'s; some browsers send the audio to their own service). HeyNav receives only the text and does not record or keep audio. The same applies in the browser.',
        'Notification access (only if you turn it on): to show on the navigation screen which app a message came from and who sent it. This is shown on the phone only and never sent to any server.',
      ]],
      ['8. Cookies and tracking', ['There are only two cookies: the account sign-in cookie (for signed-in users) and the display-language cookie (if you chose a language). No ads, no advertising cookies, no tracking or analytics tools.']],
      ['9. Outside services', [
        'To plan routes, search and draw the map, our server sends providers only the points needed, never a name or email: OSRM and Valhalla (routing), Photon and Nominatim (search), Overpass (fuel stations and traffic lights, by an area of about 5 km, not your exact position), TomTom (traffic, lanes, speed limits, addresses and places).',
        'Map tiles are loaded by your browser directly from OpenFreeMap, which therefore sees your IP address.',
        'Emails are sent through Google\'s Gmail, which receives the email address and the code.',
        'Servers and providers are also located outside Israel.',
        'We do not sell information or pass it to advertisers.',
      ]],
      ['10. Security', ['Passwords and codes are stored only as one-way hashes; connections are encrypted (HTTPS); sign-in uses a cookie that page scripts cannot read; repeated attempts are blocked. No system is perfectly secure; if a security incident affects you, we will tell you.']],
      ['11. Your rights', ['Under Israel\'s Privacy Protection Law you may see the information kept about you, ask to correct it or delete it. Most of this you can do yourself in your profile. For anything else: ' + CONTACT + '.']],
      ['12. Age', ['Accounts are for people aged 16 and over.']],
      ['13. Changes', ['If this policy changes, the date here is updated. A material change is also shown in the app.']],
    ],
  },
};

const TERMS: Record<Lang, Doc> = {
  he: {
    title: 'תנאי שימוש',
    intro: 'השימוש ב-HeyNav (באתר ובאפליקציה) כפוף לתנאים האלה. אם אינך מסכים/ה להם, אל תשתמש/י בשירות.',
    sections: [
      ['1. בטיחות קודמת לכל', [
        'HeyNav היא כלי עזר בלבד. יש לציית תמיד לחוק, לתמרורים, לרמזורים, לשוטרים ולתנאי הדרך, גם כשההנחיות באפליקציה אומרות אחרת.',
        'אין להפעיל את האפליקציה בידיים תוך כדי נהיגה. הגדירו יעד לפני הנסיעה, השתמשו בהנחיות הקוליות, או בקשו מנוסע.',
      ]],
      ['2. אין אחריות לדיוק', [
        'מסלולים, זמני הגעה, מגבלות מהירות, נתיבים, פקקים, מצלמות, דיווחים, מחירי דלק ועלויות כביש 6 מגיעים ממקורות פתוחים, מספקים ומנהגים אחרים. הם עלולים להיות שגויים, חסרים או לא מעודכנים.',
        'אפשרות ההימנעות משטחי A היא עזר בלבד. האחריות לא להיכנס לשטח שהכניסה אליו אסורה היא של הנהג.',
        'מחירי דלק לתחנות הם דיווחי נהגים. המחיר המרבי של בנזין 95 הוא נתון ממשלתי, ולא בהכרח המחיר בתחנה. עלות כביש 6 היא הערכה בלבד.',
        'השירות ניתן כמו שהוא (AS IS), בלי התחייבות שיפעל תמיד או בלי תקלות.',
      ]],
      ['3. דיווחים', [
        'דיווח שאת/ה שולח/ת מוצג לכל הנהגים. יש לדווח רק על מה שראית באמת.',
        'אסור לשלוח דיווחים כוזבים, פוגעניים או כאלה שמטרתם להטעות. אנחנו רשאים להסיר דיווחים ולחסום מדווחים.',
      ]],
      ['4. חשבון', [
        'את/ה אחראי/ת לשמור על הסיסמה ועל הגישה למייל שלך.',
        'אסור להתחזות לאחר, ואסור לבחור כינוי פוגעני. אנחנו רשאים להשעות או למחוק חשבון שמפר את התנאים.',
      ]],
      ['5. שימוש אסור', ['אסור לנסות לפרוץ לשירות, לעקוף את המגבלות שלו, להפעיל עליו כלים אוטומטיים או סריקה, להעמיס עליו, או להעתיק ממנו נתונים לשימוש מסחרי.']],
      ['6. קניין רוחני', [
        'הקוד, העיצוב והשם HeyNav שייכים למפעילי השירות.',
        'נתוני המפה: © OpenStreetMap contributors, ברישיון ODbL. נתונים נוספים שייכים לספקים שלהם (TomTom ואחרים) ונמסרים לפי הרישיונות שלהם. סימני המסחר והלוגואים של רשתות מוצגים רק כדי לזהות את התחנה או העסק, והם שייכים לבעליהם.',
        'HeyNav הוא מוצר עצמאי ואינו קשור לשום שירות ניווט אחר.',
      ]],
      ['7. הגבלת אחריות', ['במידה המרבית שהחוק מתיר, מפעילי HeyNav לא יהיו אחראים לנזק ישיר או עקיף שנגרם מהשימוש בשירות או מהסתמכות עליו, כולל עיכובים, דוחות, קנסות, תאונות או נזק לרכב.']],
      ['8. פרטיות', ['איזה מידע נאסף ואיך הוא נשמר מוסבר במדיניות הפרטיות.']],
      ['9. שינויים והפסקת השירות', ['אנחנו רשאים לשנות את השירות או את התנאים, או להפסיק את השירות. שינוי מהותי בתנאים יוצג באפליקציה.']],
      ['10. דין וסמכות', ['על התנאים חל הדין הישראלי. סמכות השיפוט הבלעדית נתונה לבתי המשפט המוסמכים בתל אביב-יפו.']],
      ['11. יצירת קשר', [CONTACT]],
    ],
  },
  en: {
    title: 'Terms of use',
    intro: 'Using HeyNav (the site and the app) is subject to these terms. If you do not agree, do not use the service.',
    sections: [
      ['1. Safety first', [
        'HeyNav is only an aid. Always obey the law, road signs, traffic lights, police and road conditions, even when the app says otherwise.',
        'Do not handle the app while driving. Set the destination before you go, use the voice guidance, or ask a passenger.',
      ]],
      ['2. No guarantee of accuracy', [
        'Routes, arrival times, speed limits, lanes, traffic, cameras, reports, fuel prices and Highway 6 costs come from open sources, providers and other drivers. They may be wrong, missing or out of date.',
        'Avoiding Area A is only an aid. The driver is responsible for not entering an area where entry is forbidden.',
        'Station fuel prices are driver reports. The 95 maximum price is a government figure, not necessarily the price at the pump. The Highway 6 cost is an estimate.',
        'The service is provided AS IS, with no promise that it will always work or work without faults.',
      ]],
      ['3. Reports', [
        'A report you send is shown to all drivers. Report only what you actually saw.',
        'False, abusive or misleading reports are forbidden. We may remove reports and block reporters.',
      ]],
      ['4. Account', [
        'You are responsible for keeping your password and email access safe.',
        'Do not impersonate others or pick an offensive nickname. We may suspend or delete an account that breaks these terms.',
      ]],
      ['5. Forbidden use', ['Do not try to break into the service, get around its limits, run automated tools or scraping against it, overload it, or copy its data for commercial use.']],
      ['6. Intellectual property', [
        'The code, design and the name HeyNav belong to the operators of the service.',
        'Map data: © OpenStreetMap contributors, under the ODbL. Other data belongs to its providers (TomTom and others) and is used under their licences. Chain trademarks and logos are shown only to identify the station or business and belong to their owners.',
        'HeyNav is an independent product, not affiliated with any other navigation service.',
      ]],
      ['7. Limitation of liability', ['To the fullest extent the law allows, the operators of HeyNav are not liable for any direct or indirect damage from using or relying on the service, including delays, tickets, fines, accidents or damage to a vehicle.']],
      ['8. Privacy', ['What information is collected and how it is kept is explained in the privacy policy.']],
      ['9. Changes and ending the service', ['We may change the service or these terms, or stop the service. A material change to the terms is shown in the app.']],
      ['10. Law and jurisdiction', ['These terms are governed by Israeli law. The competent courts of Tel Aviv-Yafo have exclusive jurisdiction.']],
      ['11. Contact', [CONTACT]],
    ],
  },
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function legalPage(kind: 'terms' | 'privacy', lang: Lang): string {
  const d = (kind === 'terms' ? TERMS : PRIVACY)[lang], he = lang === 'he';
  const other = kind === 'terms' ? 'privacy' : 'terms';
  const otherTitle = (kind === 'terms' ? PRIVACY : TERMS)[lang].title;
  const updated = (he ? 'עודכן: ' : 'Updated: ') + LEGAL_UPDATED.split('-').reverse().join('.');
  return `<!doctype html><html lang="${lang}" dir="${he ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<title>${esc(d.title)} · HeyNav</title><link rel="icon" href="/icon.svg"><style>
:root{--bg:#f1f3f5;--card:#fff;--fg:#14202b;--muted:#5b6b78;--brand:#0f766e;--line:#e2e7eb}
@media (prefers-color-scheme:dark){:root{--bg:#0f1517;--card:#172024;--fg:#e8eef0;--muted:#9aabb3;--brand:#5eead4;--line:#26343a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 48px}
.card{background:var(--card);border-radius:16px;padding:20px 20px 8px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
a{color:var(--brand)}h1{margin:0 0 4px;font-size:1.7rem}h2{font-size:1.08rem;margin:22px 0 6px}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}.brand{font-weight:800;color:var(--brand);text-decoration:none;font-size:1.2rem}
.muted{color:var(--muted);font-size:.9rem}p{margin:0 0 10px}.foot{margin-top:18px;display:flex;gap:16px;flex-wrap:wrap}
</style></head><body><main>
<div class="top"><a class="brand" href="/">HeyNav</a><a href="/${other}">${esc(otherTitle)}</a></div>
<div class="card"><h1>${esc(d.title)}</h1><p class="muted">${updated}</p><p>${esc(d.intro)}</p>
${d.sections.map(([h, ps]) => `<h2>${esc(h)}</h2>${ps.map((x) => `<p>${esc(x)}</p>`).join('')}`).join('\n')}
</div>
<div class="foot muted"><a href="/">${he ? 'חזרה לאפליקציה' : 'Back to the app'}</a><a href="/${other}">${esc(otherTitle)}</a><a href="mailto:${CONTACT}">${CONTACT}</a></div>
</main></body></html>`;
}
