# Laboratorul 6 — City Explorer cu conturi, parole și rute protejate

Caciularu Stefan Arthur, grupa 633AB

## Cum se pornește

```
cd server
docker compose up -d      # MariaDB
npm install               # prima dată (instalează și bcryptjs, jsonwebtoken)
npm run dev               # API pe http://localhost:3000
```

```
npm install               # în rădăcină, prima dată
npm run dev               # interfața pe http://localhost:5173
```

`server/.env` trebuie să conțină `JWT_SECRET=...` (model în `server/.env.example`).
Tabela `utilizatori` se creează cu blocul de la finalul `server/schema.sql`.

## Ce s-a adăugat

| Fișier | Ce face |
|---|---|
| `server/rute/auth.js` | `POST /api/auth/inregistrare` (hash bcrypt, 201 / 400 / 409) și `POST /api/auth/autentificare` (token JWT, 200 / 401) |
| `server/autentificare.js` | middleware-ul `cereToken`: 401 fără antet `Bearer`, 401 la token invalid, altfel `req.utilizator` și `next()` |
| `server/index.js` | `cereToken` pe POST, PATCH și noul `DELETE /api/destinatii/:id` (204 / 404) |
| `server/spargere.js` | scriptul de măsurare din anexa A.6 |
| `src/api/auth.js` | `inregistrare` și `autentificare` |
| `src/sesiune.js` | sesiunea în `localStorage` |
| `src/components/PaginaAutentificare.jsx`, `BaraCont.jsx` | ecranul de intrare și bara de cont |
| `src/App.jsx` | starea sesiunii, rolurile, ștergerea, mesajul de refuz |

## Întrebări probabile și răspunsuri scurte

**De ce nu se păstrează parola?** Baza de date se poate scurge (backup, greșeală). Se păstrează doar hash-ul bcrypt, din care parola nu se poate afla. La autentificare, `bcrypt.compare` trece parola primită prin aceeași funcție și compară rezultatele.

**Ce conține un hash bcrypt?** `$2b$10$` + 22 de caractere de salt + 31 de rezultat = 60. Algoritmul, costul și saltul se citesc direct din el.

**Ce e saltul?** Un șir aleator, altul la fiecare cont. Două conturi cu aceeași parolă au hash-uri diferite, iar listele de hash-uri precalculate nu mai ajută.

**Ce e costul?** De câte ori se repetă calculul: 10 = 2¹⁰ treceri. +1 la cost = de 2 ori mai lent. Încetineala e voită: un atacator cu baza furată încearcă ~15 parole pe secundă în loc de peste un milion (MD5).

**De ce nu MD5 / SHA-256?** Sunt făcute să fie rapide (sume de control). Pentru parole viteza e un defect.

**Ce e un JWT?** Text din trei părți separate prin punct: antet, conținut (`sub`, `email`, `iat`, `exp`) și semnătură. Primele două sunt doar base64url, le poate citi oricine. Semnătura se poate face doar cu `JWT_SECRET`, deci conținutul nu se poate modifica.

**De ce 401 și nu 403?** 401 = „nu știu cine ești”. 403 = „știu, dar nu ai voie”; aici toate conturile au aceleași drepturi.

**De ce același mesaj la email inexistent și la parolă greșită?** Ca să nu se poată afla ce adrese au cont. Durata încă diferă (`compare` rulează doar dacă emailul există).

**De ce GET rămâne public?** `cereToken` e pus doar ca argument pe rutele de scriere, nu cu `app.use`.

**Rolul de vizitator?** Doar o însemnare în browser. Serverul nu știe de el. Dacă cineva scrie în consolă un rol „utilizator” fals, pagina arată butoanele, dar serverul refuză cu 401: interfața ascunde, serverul decide.

**Ce face „Ieși din cont”?** Șterge sesiunea din browser. Tokenul rămâne valabil pe server până la `exp` (2 ore).

**De ce `return` înaintea ecranului de autentificare stă după hook-uri?** React cere aceleași hook-uri, în aceeași ordine, la fiecare randare.
