// Exercițiul 3a. Cererile pentru conturi.
const API_URL = 'http://localhost:3000/api'

async function trimite(cale, email, parola) {
  const response = await fetch(`${API_URL}/auth/${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  // Corpul se citește ÎNAINTE de response.ok: mesajul de eroare este chiar în el.
  // .catch: dacă serverul a trimis altceva decât JSON (o pagină de eroare), corpul rămâne {}.
  const corp = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(corp.eroare ?? `Serverul a răspuns cu ${response.status}`)
  }

  return corp
}

// întoarce { id, email }
export function inregistrare(email, parola) {
  return trimite('inregistrare', email, parola)
}

// întoarce { token, email }
export function autentificare(email, parola) {
  return trimite('autentificare', email, parola)
}
