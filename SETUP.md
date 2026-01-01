# הוראות התקנה והגדרה

## דרישות מוקדמות

- Node.js 18+ מותקן
- PostgreSQL 14+ מותקן ופועל
- npm או yarn

## שלבי התקנה

### 1. התקנת תלויות

```bash
npm run install:all
```

פקודה זו תתקין את כל התלויות עבור root, server ו-client.

### 2. הגדרת מסד הנתונים

#### יצירת מסד נתונים

```bash
psql -U postgres -c "CREATE DATABASE home_management;"
```

#### הרצת Migrations

```bash
cd server
npm run migrate
```

פקודה זו תיצור את כל הטבלאות, indexes, triggers ו-sequences במסד הנתונים.

### 3. הגדרת משתני סביבה

קובץ `.env` כבר נוצר ב-`server/.env`. יש לעדכן את הערכים הבאים:

#### חובה לעדכן:

1. **Database credentials** - אם הסיסמה של PostgreSQL שונה מ-`postgres`:
   ```
   DB_PASSWORD=your-actual-password
   DATABASE_URL=postgresql://postgres:your-actual-password@localhost:5432/home_management
   ```

2. **JWT Secret** - יש לשנות למפתח אקראי חזק:
   ```
   JWT_SECRET=your-very-long-random-secret-key-minimum-32-characters
   ```

3. **Email Configuration** - אם רוצים לשלוח אימיילים:
   ```
   SMTP_USER=your-email@gmail.com
   SMTP_PASSWORD=your-app-password
   ```

#### אופציונלי:

- `SMS_API_KEY` - אם רוצים לשלוח SMS
- `PAYMENT_GATEWAY_API_KEY` - אם רוצים אינטגרציה עם שירות סליקה

### 4. הרצת השרת

#### פיתוח (Development)

```bash
# מהתיקייה הראשית
npm run dev
```

פקודה זו תריץ את השרת והקליינט במקביל:
- Server: http://localhost:3001
- Client: http://localhost:3000

#### או בנפרד:

```bash
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client
cd client
npm run dev
```

### 5. יצירת משתמש ראשון

לאחר שהשרת פועל, ניתן ליצור משתמש ראשון דרך ה-API:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "your-password",
    "role": "SuperAdmin"
  }'
```

או דרך הממשק - גש ל-http://localhost:3000 והרשם.

## בדיקת תקינות

### בדיקת מסד הנתונים

```bash
psql -U postgres -d home_management -c "\dt"
```

צריך להציג 20 טבלאות.

### בדיקת השרת

```bash
curl http://localhost:3001/health
```

צריך להחזיר: `{"status":"ok","timestamp":"..."}`

## פתרון בעיות

### שגיאת חיבור למסד נתונים

1. ודא ש-PostgreSQL פועל: `pg_isready`
2. בדוק את פרטי החיבור ב-`.env`
3. ודא שהמסד נתונים `home_management` קיים

### שגיאת Port כבר בשימוש

שנה את ה-PORT ב-`.env`:
```
PORT=3002
```

### שגיאת Remult

אם יש שגיאות הקשורות ל-Remult, ודא שהגרסה מותקנת:
```bash
cd server && npm list remult
```

## מבנה הפרויקט

```
home-mengment/
├── server/          # Backend
│   ├── src/
│   │   ├── entities/    # Remult entities
│   │   ├── services/    # Business logic
│   │   ├── api/         # API routes
│   │   ├── middleware/  # Auth, etc.
│   │   └── migrations/   # DB migrations
│   └── .env             # Environment variables
├── client/          # Frontend
│   ├── src/
│   │   ├── stores/      # MobX stores
│   │   ├── pages/       # React pages
│   │   └── components/  # UI components
└── package.json     # Root workspace
```

## תמיכה

לשאלות או בעיות, בדוק את ה-logs:
- Server logs: בטרמינל שבו רץ השרת
- Client logs: בקונסול הדפדפן











