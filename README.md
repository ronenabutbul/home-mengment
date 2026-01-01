# מערכת ניהול ועד בית

מערכת מלאה לניהול ועד בית עם React, Node.js, MobX, Remult ו-PostgreSQL.

## טכנולוגיות

- **Frontend**: React + TypeScript + Vite + MobX
- **Backend**: Node.js + Express + TypeScript + Remult
- **Database**: PostgreSQL
- **Authentication**: JWT

## התקנה

### דרישות מוקדמות

- Node.js 18+
- PostgreSQL 14+
- npm או yarn

### שלבי התקנה

1. התקנת תלויות:
```bash
npm run install:all
```

2. הגדרת מסד הנתונים:
   - צור מסד נתונים PostgreSQL בשם `home_management`
   - העתק את `server/.env.example` ל-`server/.env` ועדכן את הפרטים

3. הרצת migrations:
```bash
cd server
npm run migrate
```

4. הרצת השרת:
```bash
npm run dev
```

השרת ירוץ על `http://localhost:3001` והקליינט על `http://localhost:3000`

## מבנה הפרויקט

```
home-mengment/
├── server/          # Backend (Node.js + Remult)
│   ├── src/
│   │   ├── entities/    # Remult entities
│   │   ├── services/    # Business logic
│   │   ├── middleware/  # Auth, validation, etc.
│   │   └── index.ts
│   └── package.json
├── client/          # Frontend (React + MobX)
│   ├── src/
│   │   ├── stores/      # MobX stores
│   │   ├── components/  # UI components
│   │   ├── pages/       # Pages/routes
│   │   └── App.tsx
│   └── package.json
└── package.json     # Root workspace
```

## תכונות עיקריות

- ניהול מבנים ודירות
- הנפקת קבלות (עמידה בתקני רשות המיסים)
- אזור אישי לבעלי דירות
- תשלומים (סליקה)
- תזרים מזומנים
- התראות אוטומטיות
- דוחות וייצוא לאקסל
- גיבויים אוטומטיים
- Audit log

## רישיון

Private











