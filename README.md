# המסע אל הטירה – לקבלת הדיפלומה 🏰🎓

משחק פלטפורמה ויריות בדפדפן. בוחרים סטודנט או סטודנטית, מטפסים בסולמות דרך 4 עולמים: היער המכושף, קמפוס בר-אילן, מערת הקריסטלים וחומות הטירה. בדרך מתחמקים מסלעים, ספרים, דפי מבחן וחביות אש, מביסים בוס בכל שלב, ובסוף מצילים את הנסיך או הנסיכה.

- כניסה עם כינוי בלבד (הזדהות אנונימית ב-Firebase)
- לוח מובילים משותף ב-Cloud Firestore
- מתאים למחשב (מקלדת) ולנייד (כפתורי מגע, מצב רוחבי)
- כל הגרפיקה, הדמויות והסאונד נוצרים בקוד: בלי תמונות ובלי קבצי שמע

## שליטה
| פעולה | מחשב | נייד |
|---|---|---|
| תנועה | ← → או A D | חצים משמאל |
| טיפוס בסולם | ↑ ↓ או W S | ▲ ▼ |
| קפיצה | רווח | כפתור קפיצה |
| יריה | X או J (עם ↑ – למעלה) | כפתור יריה (עם ▲ – למעלה) |
| השהיה | P / Esc | ⏸ |

## הרצה מקומית
```
python -m http.server 5173 --directory public
```
ואז לפתוח http://localhost:5173. בלי מפתח Firebase, לוח המובילים נשמר רק בדפדפן (localStorage).

לבדיקה מקומית אפשר להתחיל משלב מסוים: http://localhost:5173/?level=2 (קמפוס בר-אילן). זה עובד רק ב-localhost, לא באתר המפורסם.

## GitHub Pages
המשחק פורסם גם בכתובת https://arieli88.github.io/castle_game/ מתוך הענף `gh-pages`, שמכיל רק את `public/`. אחרי שינוי ב-`main`, מעדכנים את האתר כך:
```
git subtree split --prefix public -b gh-pages
git push -f origin gh-pages
```

## חיבור Firebase
1. ב-Firebase Console: יוצרים פרויקט, ואז Web App ומעתיקים את `firebaseConfig`.
2. מדביקים אותו ב-`public/js/firebase-config.js`.
3. ב-Authentication: מפעילים את **Anonymous**.
4. ב-Firestore Database: יוצרים מסד נתונים (Production mode).
5. מפרסמים את הכללים והאתר:
```
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy --only firestore:rules,hosting
```

## קבצים
- `public/` – קובצי המשחק
- `firestore.rules` – כללי אבטחה: קריאה לכולם, כתיבה רק של תוצאה עצמית ותקינה
- `firebase.json` – הגדרות Hosting ו-Firestore
- `PRD.md` – התכנון
- `CLAUDE.md` – הנחיות לסוכן
