// Exercițiul 1. Crearea contului și autentificarea, montate sub /api/auth.
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'

const router = Router()

// Același mesaj pentru email inexistent și pentru parolă greșită (exercițiul 1c):
// două mesaje diferite i-ar spune oricui ce adrese au cont.
const MESAJ_ESEC = 'Email sau parolă greșite.'

// Exercițiul 1b. POST /api/auth/inregistrare, cu { email, parola }
router.post('/inregistrare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ eroare: 'Lipsește emailul sau nu conține @.' })
  }
  if (typeof parola !== 'string' || parola.length < 8) {
    return res.status(400).json({ eroare: 'Parola trebuie să aibă cel puțin 8 caractere.' })
  }

  const emailCurat = email.trim().toLowerCase()

  // În bază ajunge doar hash-ul. 10 este costul: 2^10 treceri ale calculului intern.
  // bcrypt alege singur saltul și îl scrie în interiorul rezultatului.
  const hash = await bcrypt.hash(parola, 10)

  try {
    const [rezultat] = await pool.query(
      'INSERT INTO utilizatori (email, parola_hash) VALUES (?, ?)',
      [emailCurat, hash],
    )

    // 201 și doar { id, email }: nici parola, nici hash-ul nu pleacă înapoi
    res.status(201).json({ id: String(rezultat.insertId), email: emailCurat })
  } catch (error) {
    // UNIQUE pe email: al doilea cont cu aceeași adresă aruncă ER_DUP_ENTRY
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' })
    }

    // orice altă eroare merge mai departe, iar Express răspunde cu 500
    throw error
  }
})

// Exercițiul 1c. POST /api/auth/autentificare, cu { email, parola }
router.post('/autentificare', async (req, res) => {
  const { email, parola } = req.body ?? {}

  if (typeof email !== 'string' || typeof parola !== 'string') {
    return res.status(400).json({ eroare: 'Emailul și parola sunt obligatorii.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, email, parola_hash FROM utilizatori WHERE email = ?',
    [email.trim().toLowerCase()],
  )
  const utilizator = randuri[0]

  // compare trece parola primită prin aceeași funcție, cu saltul și costul
  // citite din hash, și compară rezultatele. Parola nu se „decriptează”.
  const corecta =
    utilizator !== undefined && (await bcrypt.compare(parola, utilizator.parola_hash))

  // un singur if pentru ambele eșecuri, deci un singur mesaj
  if (!corecta) {
    return res.status(401).json({ eroare: MESAJ_ESEC })
  }

  // Tokenul: { sub, email } + iat și exp puse automat, semnat cu cheia din .env.
  // Conținutul se poate citi de oricine, deci în el nu se pune nimic secret.
  const token = jwt.sign(
    { sub: String(utilizator.id), email: utilizator.email },
    process.env.JWT_SECRET,
    { expiresIn: '2h' },
  )

  res.json({ token, email: utilizator.email })
})

export default router
