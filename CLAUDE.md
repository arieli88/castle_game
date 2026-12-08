# CLAUDE.md – הנחיות לסוכן

## הפרויקט
"המסע אל הטירה" – משחק פלטפורמה בדפדפן (HTML5 Canvas, JS מודולים, בלי שלב בנייה). התכנון ב-`PRD.md`.

## מבנה
- `public/index.html` – מסכים, קנבס, כפתורי מגע.
- `public/css/style.css` – עיצוב (RTL, נייד + מחשב).
- `public/js/main.js` – זרימת מסכים, כינוי, לוח מובילים.
- `public/js/game.js` – מנוע: פיזיקה, ישויות, ציור עולם, HUD.
- `public/js/art.js` – ציור כל הדמויות, האויבים, הבוסים והחפצים (וקטורי, בקוד).
- `public/js/backgrounds.js` – רקעי פרלקסה, פלטפורמות וסולמות לכל עולם.
- `public/js/levels.js` – הגדרות שלבים ובניית מפה (מחולל עם seed קבוע).
- `public/js/audio.js` – אפקטים ומוזיקה ב-Web Audio.
- `public/js/input.js` – מקלדת ומגע.
- `public/js/firebase.js` + `firebase-config.js` – הזדהות אנונימית ולוח מובילים. בלי מפתח – עובד עם localStorage.
- `firestore.rules`, `firebase.json` – הגדרות Firebase.

## כללים
- ממשק בעברית, `dir="rtl"`. קוד ומזהים באנגלית.
- לא אוספים מידע אישי מעבר לכינוי. כל טקסט ממשתמשים מוצג עם `textContent` בלבד.
- כל שינוי בשדות של `scores` – לעדכן גם את `firestore.rules`.
- דמויות מקוריות בלבד: לא להעתיק דמויות, לוגואים או גרפיקה ממשחקים או סרטים קיימים.
- לשמור על ביצועים בנייד: בלי `ctx.filter`, מעט חלקיקים, ציור רק של מה שבמסך.
- להריץ מקומית: `python -m http.server 5173 --directory public` ולפתוח http://localhost:5173.
- לשמור גרסאות ב-git אחרי כל שלב עובד.
