import { useEffect, useState } from 'react'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import {
  getDestinatii,
  postDestinatie,
  patchVizitat,
  stergeDestinatie,
} from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import Rezumat from './components/Rezumat.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './components/PanouStatistici.jsx'
import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import './App.css'

// Exercițiul 3f: transformă eroarea unei operații într-un rând de text pentru pagină
function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }

  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  // Exercițiul 3c: sesiunea, citită din localStorage la pornire.
  // Forma cu funcție: citesteSesiune rulează o singură dată, la prima randare.
  const [sesiune, setSesiune] = useState(citesteSesiune)

  // Starea încărcării listei
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)

  // Exercițiul 3f: o stare SEPARATĂ pentru erorile operațiilor de scriere.
  // Dacă un 401 ar ajunge în „eroare”, ar dispărea toată pagina.
  const [eroareOperatie, setEroareOperatie] = useState(null)
  const [seTrimite, setSeTrimite] = useState(false)
  const [cautare, setCautare] = useState('')

  // Lista este publică: se încarcă o dată, la pornire, fără token
  useEffect(() => {
    async function incarca() {
      try {
        const rezultat = await getDestinatii()
        setDestinatii(rezultat)
        setEroare(null)
      } catch (error) {
        setEroare(error.message)
      } finally {
        setIncarcare(false)
      }
    }

    incarca()
  }, [])

  // ---- Sesiunea: cele trei ieșiri ale ecranului de autentificare

  function handleIntrare(token, email) {
    const noua = { rol: 'utilizator', email, token }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareOperatie(null)
  }

  function handleVizitator() {
    const noua = { rol: 'vizitator' }
    scrieSesiune(noua)
    setSesiune(noua)
    setEroareOperatie(null)
  }

  // șterge cheia din browser; starea null readuce ecranul de autentificare.
  // Serverul nu află nimic: tokenul rămâne valabil până la exp.
  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setEroareOperatie(null)
  }

  // ---- Operațiile de scriere: toate trimit sesiune.token (exercițiul 3d)

  async function handleToggle(id) {
    const destinatie = destinatii.find((d) => d.id === id)
    try {
      const salvata = await patchVizitat(id, !destinatie.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
      setEroareOperatie(null)
    } catch (error) {
      setEroareOperatie(explica(error))
    }
  }

  async function handleAdd(destinatie) {
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(destinatie, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
      setEroareOperatie(null)
      return true
    } catch (error) {
      setEroareOperatie(explica(error))
      return false
    } finally {
      setSeTrimite(false)
    }
  }

  // scoate destinația din listă abia DUPĂ ce serverul a confirmat (204)
  async function handleSterge(id) {
    try {
      await stergeDestinatie(id, sesiune.token)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
      setEroareOperatie(null)
    } catch (error) {
      setEroareOperatie(explica(error))
    }
  }

  // ---- Întoarcerile devreme stau DUPĂ toate useState și useEffect.
  // Un return înaintea lor ar schimba numărul de hook-uri între randări,
  // iar React ar opri aplicația cu „Rendered fewer hooks than expected”.

  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  if (incarcare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare">Se încarcă destinațiile...</p>
      </main>
    )
  }

  if (eroare) {
    return (
      <main>
        <h1>City Explorer</h1>
        <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>
      </main>
    )
  }

  // Exercițiul 3e: se calculează la fiecare randare, nu o singură dată
  const autentificat = sesiune.rol === 'utilizator'

  const nevizitate = getNevizitate(destinatii)

  const text = cautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) => d.oras.toLowerCase().includes(text) || d.tara.toLowerCase().includes(text),
  )

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      <Rezumat
        total={destinatii.length}
        nevizitate={nevizitate.length}
        zile={totalZile(nevizitate)}
      />

      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
        </p>
      )}

      {eroareOperatie && <p className="stare eroare">{eroareOperatie}</p>}

      <Cautare valoare={cautare} onChange={setCautare} />
      <PanouStatistici />

      {destinatii.length === 0 ? (
        <p className="gol">Nu există nicio destinație.</p>
      ) : afisate.length === 0 ? (
        <p className="gol">Niciun rezultat pentru „{cautare.trim()}”.</p>
      ) : (
        <ListaDestinatii
          destinatii={afisate}
          onToggle={handleToggle}
          onSterge={handleSterge}
          autentificat={autentificat}
        />
      )}
    </main>
  )
}
