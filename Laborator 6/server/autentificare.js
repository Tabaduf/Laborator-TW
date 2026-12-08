// Exercițiul 2a. Middleware-ul care cere un token valid.
// Se trece ca argument doar pe rutele care modifică date; celelalte rămân publice.
import jwt from 'jsonwebtoken'

export function cereToken(req, res, next) {
  const antet = req.headers.authorization ?? ''

  // Fără antet sau fără cuvântul „Bearer ”: serverul nu știe cine ești, deci 401.
  // return: altfel s-ar apela și next(), iar ruta ar încerca să răspundă a doua oară.
  if (!antet.startsWith('Bearer ')) {
    return res.status(401).json({ eroare: 'Lipsește tokenul.' })
  }

  // jwt.verify nu întoarce false la un token greșit, ci aruncă o eroare
  // (semnătură greșită, token stricat sau expirat), deci stă într-un try.
  try {
    // slice(7) taie cele șapte caractere „Bearer ” și lasă doar tokenul
    req.utilizator = jwt.verify(antet.slice(7), process.env.JWT_SECRET)
  } catch {
    // tot 401, dar alt mesaj, ca la depanare să se vadă de ce a fost refuzat
    return res.status(401).json({ eroare: 'Tokenul nu este valabil.' })
  }

  // next() stă în afara lui try: o eroare din rută nu trebuie să devină „token invalid”
  next()
}
