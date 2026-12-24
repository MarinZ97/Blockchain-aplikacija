<script setup>
import { computed, ref, watch } from 'vue'
import { isAddress } from 'ethers'
import { useWalletStore } from '@/stores/wallet'

const wallet = useWalletStore()
const ucitavanje = ref(false)
const saldo = ref('0')
const ukupno = ref('0')
const granica = ref('0')
const administrator = ref(false)
const turniri = ref([])
const nagrade = ref([])
const zahtjevi = ref([])
const sezone = ref([])
const vidljiviZahtjevi = computed(() => administrator.value
  ? zahtjevi.value
  : zahtjevi.value.filter((zahtjev) => zahtjev.igrac.toLowerCase() === wallet.adresa.toLowerCase()))

const nazivTurnira = ref('')
const prijava = ref({ turnirId: '', adresa: '' })
const rezultat = ref({ turnirId: '', pobjednik: '', vrijednost: '' })
const potvrdaTurnira = ref('')
const novaNagrada = ref({ naziv: '', cijena: '', zaliha: '' })
const nazivSezone = ref('')
const noviTurnirSezone = ref({ sezonaId: '', turnirId: '' })
const provjeraSudionika = ref({ turnirId: '', adresa: '' })
const provjeraPoruka = ref('')
const provjeraGreska = ref('')
const provjeraUTijeku = ref(false)

function kratkaAdresa(adresa) {
  return `${adresa.slice(0, 6)}…${adresa.slice(-4)}`
}

function broj(tekst) {
  if (!/^\d+$/.test(String(tekst))) throw new Error('Unesi nenegativan cijeli broj.')
  return BigInt(tekst)
}

async function osvjezi() {
  if (!wallet.povezano) return
  const adresa = wallet.adresa
  ucitavanje.value = true
  try {
    const { token, modul, liga } = wallet.ugovori()
    const [bodovi, supply, limit, jeAdmin, brojTurnira, brojNagrada, brojZahtjeva] = await Promise.all([
      token.balanceOf(adresa), token.totalSupply(), token.granica(),
      token.jeAdministrator(adresa), modul.brojTurnira(),
      modul.brojNagrada(), modul.brojZahtjeva(),
    ])
    if (wallet.adresa !== adresa) return
    saldo.value = bodovi.toString()
    ukupno.value = supply.toString()
    granica.value = limit.toString()
    administrator.value = jeAdmin

    const noviTurniri = []
    for (let id = 1n; id <= brojTurnira; id++) {
      const podatak = await modul.dohvatiTurnir(id)
      noviTurniri.push({ id: id.toString(), naziv: podatak.naziv, pobjednik: podatak.pobjednik,
        rezultat: podatak.rezultat.toString(), potvrdjen: podatak.potvrdjen })
    }
    if (liga) {
      const noveSezone = []
      const sezonaPoTurniru = new Map()
      const evidentiranoPoTurniru = new Map()
      const ukupnoSezona = await liga.brojSezona()
      for (let id = 1n; id <= ukupnoSezona; id++) {
        const podatak = await liga.dohvatiSezonu(id)
        const turnirIds = []
        for (let indeks = 0n; indeks < podatak.brojTurnira; indeks++) {
          const turnirId = await liga.turnirSezone(id, indeks)
          turnirIds.push(turnirId.toString())
          sezonaPoTurniru.set(turnirId.toString(), id.toString())
          evidentiranoPoTurniru.set(turnirId.toString(), await liga.pobjedaEvidentirana(turnirId))
        }
        const poredak = []
        for (let indeks = 0n; indeks < podatak.brojIgraca; indeks++) {
          const adresa = await liga.igracSezone(id, indeks)
          poredak.push({ adresa, pobjede: await liga.pobjedeIgraca(id, adresa) })
        }
        poredak.sort((a, b) => a.pobjede === b.pobjede
          ? a.adresa.toLowerCase().localeCompare(b.adresa.toLowerCase())
          : a.pobjede > b.pobjede ? -1 : 1)
        poredak.forEach((igrac, indeks) => {
          igrac.mjesto = indeks > 0 && igrac.pobjede === poredak[indeks - 1].pobjede
            ? poredak[indeks - 1].mjesto : indeks + 1
          igrac.pobjede = igrac.pobjede.toString()
        })
        noveSezone.push({ id: id.toString(), naziv: podatak.naziv,
          zakljucena: podatak.zakljucena, brojTurnira: podatak.brojTurnira.toString(),
          evidentiranih: podatak.evidentiranih.toString(), turnirIds, poredak })
      }
      sezone.value = noveSezone
      noviTurniri.forEach((turnir) => {
        turnir.sezonaId = sezonaPoTurniru.get(turnir.id) || ''
        turnir.evidentiran = evidentiranoPoTurniru.get(turnir.id) || false
      })
    } else {
      sezone.value = []
    }
    turniri.value = noviTurniri

    const noveNagrade = []
    for (let id = 1n; id <= brojNagrada; id++) {
      const podatak = await modul.dohvatiNagradu(id)
      noveNagrade.push({ id: id.toString(), naziv: podatak.naziv, cijena: podatak.cijena.toString(),
        preostalo: podatak.preostalaZaliha.toString(), pocetno: podatak.pocetnaZaliha.toString() })
    }
    nagrade.value = noveNagrade

    const noviZahtjevi = []
    for (let id = 1n; id <= brojZahtjeva; id++) {
      const podatak = await modul.dohvatiZahtjev(id)
      noviZahtjevi.push({ id: id.toString(), igrac: podatak.igrac,
        nagradaId: podatak.nagradaId.toString(), preuzeto: podatak.preuzeto })
    }
    zahtjevi.value = noviZahtjevi
  } catch (e) {
    wallet.greska = e.reason || e.shortMessage || e.message
  } finally {
    ucitavanje.value = false
  }
}

async function posalji(poziv) {
  const uspjelo = await wallet.posalji(poziv)
  if (uspjelo) await osvjezi()
}

async function provjeriSudionika() {
  provjeraPoruka.value = ''
  provjeraGreska.value = ''
  provjeraUTijeku.value = true
  try {
    const turnirId = broj(provjeraSudionika.value.turnirId)
    const adresa = provjeraSudionika.value.adresa.trim()
    if (!isAddress(adresa)) throw new Error('Unesi ispravnu adresu novčanika.')
    const { modul } = wallet.ugovori()
    if (turnirId === 0n || turnirId > await modul.brojTurnira()) throw new Error('Turnir ne postoji.')
    const prijavljen = await modul.jeSudionik(turnirId, adresa)
    provjeraPoruka.value = prijavljen
      ? `Adresa je prijavljena na turnir #${turnirId}.`
      : `Adresa nije prijavljena na turnir #${turnirId}.`
  } catch (e) {
    provjeraGreska.value = e.reason || e.shortMessage || e.message
  } finally {
    provjeraUTijeku.value = false
  }
}

watch(() => wallet.adresa, () => {
  administrator.value = false
  osvjezi()
}, { immediate: true })
</script>

<template>
  <main>
    <section class="intro">
      <div>
        <p class="eyebrow">Turniri · BOD · nagrade</p>
        <h2>Od rezultata do nagrade.</h2>
        <p>Organizator prijavljuje igrače i potvrđuje pobjednika. Pobjednik dobiva 10 BOD, a bodove može potrošiti na dostupnu nagradu.</p>
      </div>
      <div class="intro-aside">
        <span class="dot"></span>
        {{ wallet.povezano ? (administrator ? 'Povezan administrator' : 'Povezan novčanik') : 'Poveži novčanik za radnje' }}
      </div>
    </section>

    <div v-if="!wallet.povezano" class="empty">Poveži MetaMask na mreži Sepolia za prikaz bodova, turnira i nagrada.</div>

    <template v-else>
      <div class="stats">
        <article class="stat"><span>Moj saldo</span><strong>{{ saldo }} BOD</strong></article>
        <article class="stat"><span>Izdano</span><strong>{{ ukupno }} / {{ granica }}</strong></article>
        <article class="stat"><span>Turniri</span><strong>{{ turniri.length }}</strong></article>
        <article class="stat"><span>Nagrade</span><strong>{{ nagrade.length }}</strong></article>
      </div>

      <section v-if="wallet.ligaDostupna" class="league">
        <div class="section-heading"><h2>Liga i sezone</h2><span class="hint">Poredak se računa iz potvrđenih pobjeda.</span></div>
        <div v-if="sezone.length" class="cards">
          <article v-for="sezona in sezone" :key="sezona.id" class="card league-card">
            <div class="card-top"><span class="pill">Sezona #{{ sezona.id }}</span><span>{{ sezona.zakljucena ? 'Zaključena' : 'U tijeku' }}</span></div>
            <h3>{{ sezona.naziv }}</h3>
            <p class="small">Evidentirani turniri: {{ sezona.evidentiranih }} / {{ sezona.brojTurnira }}</p>
            <p class="small">Turniri: {{ sezona.turnirIds.length ? sezona.turnirIds.join(', ') : 'još nisu dodani' }}</p>
            <h4>Poredak</h4>
            <ol v-if="sezona.poredak.length" class="standings">
              <li v-for="igrac in sezona.poredak" :key="igrac.adresa">
                <span :title="igrac.adresa">{{ igrac.mjesto }}. {{ kratkaAdresa(igrac.adresa) }}</span>
                <strong>Pobjede: {{ igrac.pobjede }}</strong>
              </li>
            </ol>
            <p v-else class="small">Još nema potvrđenih pobjeda.</p>
            <RouterLink class="league-link" :to="`/sezone/${sezona.id}`">Otvori cijeli poredak</RouterLink>
            <button v-if="administrator && !sezona.zakljucena && sezona.brojTurnira !== '0' && sezona.brojTurnira === sezona.evidentiranih"
              :disabled="wallet.uTijeku" @click="posalji(({ liga }) => liga.zakljuciSezonu(BigInt(sezona.id)))">
              Zaključi sezonu
            </button>
          </article>
        </div>
        <p v-else class="empty">Još nema otvorenih sezona.</p>

        <section v-if="administrator" class="panel">
          <div class="section-heading"><h2>Upravljanje ligom</h2><span class="hint">Turnir se dodaje sezoni prije unosa rezultata.</span></div>
          <div class="forms">
            <form @submit.prevent="posalji(({ liga }) => liga.otvoriSezonu(nazivSezone))">
              <h3>Otvori sezonu</h3>
              <label>Naziv <input v-model="nazivSezone" required placeholder="npr. Zimska liga"></label>
              <button :disabled="wallet.uTijeku">Otvori sezonu</button>
            </form>
            <form @submit.prevent="posalji(({ liga }) => liga.dodajTurnir(broj(noviTurnirSezone.sezonaId), broj(noviTurnirSezone.turnirId)))">
              <h3>Dodaj turnir sezoni</h3>
              <label>ID sezone <input v-model="noviTurnirSezone.sezonaId" required inputmode="numeric" placeholder="1"></label>
              <label>ID turnira <input v-model="noviTurnirSezone.turnirId" required inputmode="numeric" placeholder="2"></label>
              <button :disabled="wallet.uTijeku">Dodaj turnir</button>
            </form>
          </div>
        </section>
      </section>

      <div class="section-heading">
        <h2>Turniri</h2>
        <button class="subtle" type="button" :disabled="ucitavanje" @click="osvjezi">Osvježi podatke</button>
      </div>
      <div v-if="turniri.length" class="cards">
        <article v-for="turnir in turniri" :key="turnir.id" class="card">
          <div class="card-top"><span class="pill">Turnir #{{ turnir.id }}</span><span>{{ turnir.potvrdjen ? 'Potvrđen' : 'U tijeku' }}</span></div>
          <h3>{{ turnir.naziv }}</h3>
          <p v-if="turnir.sezonaId" class="small">Sezona #{{ turnir.sezonaId }} · {{ turnir.evidentiran ? 'Pobjeda u poretku' : 'Čeka evidentiranje' }}</p>
          <p v-if="turnir.pobjednik !== '0x0000000000000000000000000000000000000000'" class="small">
            Pobjednik: {{ turnir.pobjednik }}<br>Rezultat: {{ turnir.rezultat }}
          </p>
          <p v-else class="small">Rezultat još nije unesen.</p>
          <button v-if="turnir.sezonaId && turnir.potvrdjen && !turnir.evidentiran" :disabled="wallet.uTijeku"
            @click="posalji(({ liga }) => liga.evidentirajPobjedu(BigInt(turnir.id)))">Evidentiraj pobjedu u ligi</button>
          <button v-if="administrator && turnir.sezonaId && !turnir.potvrdjen" :disabled="wallet.uTijeku"
            @click="posalji(({ liga }) => liga.ukloniTurnir(BigInt(turnir.sezonaId), BigInt(turnir.id)))">Ukloni iz sezone</button>
        </article>
      </div>
      <p v-else class="empty">Još nema turnira.</p>

      <section class="panel">
        <div class="section-heading"><h2>Provjeri sudionika</h2><span class="hint">Javna provjera bez transakcije.</span></div>
        <form class="participant-check" @submit.prevent="provjeriSudionika">
          <label>ID turnira <input v-model="provjeraSudionika.turnirId" required inputmode="numeric" placeholder="1" @input="provjeraPoruka = ''; provjeraGreska = ''"></label>
          <label>Adresa igrača <input v-model="provjeraSudionika.adresa" required placeholder="0x..." @input="provjeraPoruka = ''; provjeraGreska = ''"></label>
          <button :disabled="provjeraUTijeku">Provjeri</button>
        </form>
        <p v-if="provjeraPoruka" class="small" role="status">{{ provjeraPoruka }}</p>
        <p v-if="provjeraGreska" class="small" role="alert">{{ provjeraGreska }}</p>
      </section>

      <section v-if="administrator" class="panel">
        <div class="section-heading"><h2>Organizator turnira</h2><span class="hint">Radnje zahtijevaju administratorsku ulogu.</span></div>
        <div class="forms">
          <form @submit.prevent="posalji(({ modul }) => modul.otvoriTurnir(nazivTurnira))">
            <h3>Otvori turnir</h3>
            <label>Naziv <input v-model="nazivTurnira" required placeholder="npr. Subotnji turnir"></label>
            <button :disabled="wallet.uTijeku">Otvori turnir</button>
          </form>
          <form @submit.prevent="posalji(({ modul }) => modul.prijaviSudionika(broj(prijava.turnirId), prijava.adresa))">
            <h3>Prijavi sudionika</h3>
            <label>ID turnira <input v-model="prijava.turnirId" required inputmode="numeric" placeholder="1"></label>
            <label>Adresa igrača <input v-model="prijava.adresa" required placeholder="0x..."></label>
            <button :disabled="wallet.uTijeku">Prijavi</button>
          </form>
          <form @submit.prevent="posalji(({ modul }) => modul.unesiRezultat(broj(rezultat.turnirId), rezultat.pobjednik, broj(rezultat.vrijednost)))">
            <h3>Unesi rezultat</h3>
            <label>ID turnira <input v-model="rezultat.turnirId" required inputmode="numeric" placeholder="1"></label>
            <label>Adresa pobjednika <input v-model="rezultat.pobjednik" required placeholder="0x..."></label>
            <label>Rezultat pobjednika <input v-model="rezultat.vrijednost" required inputmode="numeric" placeholder="0"></label>
            <button :disabled="wallet.uTijeku">Spremi rezultat</button>
          </form>
          <form @submit.prevent="posalji(({ modul }) => modul.potvrdiPobjednika(broj(potvrdaTurnira)))">
            <h3>Potvrdi pobjednika</h3>
            <p class="small">Potvrda dodjeljuje 10 BOD prijavljenom pobjedniku.</p>
            <label>ID turnira <input v-model="potvrdaTurnira" required inputmode="numeric" placeholder="1"></label>
            <button :disabled="wallet.uTijeku">Potvrdi pobjednika</button>
          </form>
        </div>
      </section>

      <div class="section-heading"><h2>Nagradna trgovina</h2><span class="hint">Zahtjev odmah troši cijenu u BOD.</span></div>
      <div v-if="nagrade.length" class="cards">
        <article v-for="nagrada in nagrade" :key="nagrada.id" class="card reward">
          <span class="pill">Nagrada #{{ nagrada.id }}</span>
          <h3>{{ nagrada.naziv }}</h3>
          <p class="price">{{ nagrada.cijena }} BOD</p>
          <p class="small">Preostalo: {{ nagrada.preostalo }} / {{ nagrada.pocetno }}</p>
          <button :disabled="wallet.uTijeku" @click="posalji(({ modul }) => modul.zatraziNagradu(BigInt(nagrada.id)))">Zatraži nagradu</button>
        </article>
      </div>
      <p v-else class="empty">Još nema nagrada.</p>

      <section v-if="administrator" class="panel">
        <div class="section-heading"><h2>Za organizatora</h2><span class="hint">Objava nagrade i potvrda preuzimanja.</span></div>
        <form class="reward-form" @submit.prevent="posalji(({ modul }) => modul.dodajNagradu(novaNagrada.naziv, broj(novaNagrada.cijena), broj(novaNagrada.zaliha)))">
          <label>Naziv nagrade <input v-model="novaNagrada.naziv" required placeholder="npr. Društvena igra"></label>
          <label>Cijena u BOD <input v-model="novaNagrada.cijena" required inputmode="numeric" placeholder="6"></label>
          <label>Zaliha <input v-model="novaNagrada.zaliha" required inputmode="numeric" placeholder="2"></label>
          <button :disabled="wallet.uTijeku">Dodaj nagradu</button>
        </form>
      </section>

      <div class="section-heading"><h2>{{ administrator ? 'Zahtjevi za nagrade' : 'Moji zahtjevi za nagrade' }}</h2></div>
      <div v-if="vidljiviZahtjevi.length" class="requests">
        <article v-for="zahtjev in vidljiviZahtjevi" :key="zahtjev.id" class="request">
          <div><strong>Zahtjev #{{ zahtjev.id }}</strong><p class="small">Nagrada #{{ zahtjev.nagradaId }} · {{ zahtjev.igrac }}</p></div>
          <span v-if="zahtjev.preuzeto" class="pill">Preuzeto</span>
          <button v-else-if="administrator" :disabled="wallet.uTijeku" @click="posalji(({ modul }) => modul.potvrdiPreuzimanje(BigInt(zahtjev.id)))">Potvrdi preuzimanje</button>
          <span v-else class="pill pending">Čeka potvrdu preuzimanja</span>
        </article>
      </div>
      <p v-else class="empty">{{ administrator ? 'Još nema zahtjeva.' : 'Još nisi zatražio nagradu.' }}</p>
    </template>
  </main>
</template>

<style scoped>
.intro { display: flex; justify-content: space-between; gap: 30px; align-items: flex-end; background: #e0eee8; border: 1px solid #cce2d7; border-radius: 22px; padding: 32px; }
.intro h2 { font-size: clamp(29px, 4vw, 43px); margin-bottom: 10px; }
.intro p:last-child { max-width: 650px; margin: 0; color: #46615b; }
.intro-aside { flex: 0 0 auto; display: flex; gap: 9px; align-items: center; padding: 10px 13px; border-radius: 99px; background: white; font-size: 13px; font-weight: 700; }
.dot { width: 8px; height: 8px; background: #35a878; border-radius: 50%; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin: 18px 0 36px; }
.stat, .card, .panel, .request { background: white; border: 1px solid #e1e9e3; border-radius: 16px; }
.stat { padding: 20px; }
.stat span { display: block; color: #6b8079; font-size: 13px; margin-bottom: 8px; }
.stat strong { font-family: 'Space Grotesk', sans-serif; font-size: 26px; }
.section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 34px 0 14px; }
.section-heading h2 { margin: 0; }
.hint, .small { color: #698079; font-size: 13px; overflow-wrap: anywhere; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.card { min-height: 165px; padding: 20px; }
.card-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 12px; color: #678078; margin-bottom: 16px; }
.pill { display: inline-block; border-radius: 99px; background: #e8f4ec; color: #2e6e52; padding: 6px 10px; font-size: 12px; font-weight: 700; }
.pill.pending { background: #fff3d6; color: #76520d; }
.card h3 { overflow-wrap: anywhere; }
.empty { padding: 28px; border: 1px dashed #cbd9ce; border-radius: 16px; color: #688077; background: #fafcf9; }
.panel { padding: 24px; margin-top: 30px; }
.panel .section-heading { margin-top: 0; }
.forms { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
form { padding: 20px; border: 1px solid #e9eee9; border-radius: 14px; background: #fbfcfa; }
form h3 { margin-bottom: 16px; }
label { display: block; font-size: 13px; font-weight: 700; margin: 12px 0; }
input { display: block; width: 100%; margin-top: 6px; padding: 10px 11px; border: 1px solid #cedbd2; border-radius: 9px; background: white; min-width: 0; }
input:focus { outline: 2px solid #77c1a8; border-color: transparent; }
button { border: 0; border-radius: 9px; padding: 10px 14px; background: #176f5d; color: white; font-weight: 700; }
button:disabled { opacity: .5; cursor: wait; }
.subtle { background: transparent; color: #176f5d; padding-right: 0; }
.reward .price { color: #176f5d; font-size: 23px; font-weight: 700; margin: 10px 0 0; }
.reward button { margin-top: 12px; }
.reward-form { display: grid; grid-template-columns: 2fr 1fr 1fr auto; align-items: end; gap: 12px; }
.participant-check { display: grid; grid-template-columns: 1fr 2fr auto; align-items: end; gap: 12px; }
.participant-check label { margin: 0; }
.participant-check button { min-height: 41px; }
.reward-form label { margin: 0; }
.reward-form button { min-height: 41px; }
.requests { display: grid; gap: 10px; }
.request { display: flex; justify-content: space-between; align-items: center; gap: 18px; padding: 15px 20px; }
.request p { margin: 4px 0 0; }
.league-card { min-height: 270px; }
.league-card h4 { margin: 18px 0 8px; }
.league-card button { margin-top: 16px; }
.league-link { display: inline-block; margin-top: 16px; font-size: 13px; font-weight: 700; }
.standings { list-style: none; padding: 0; margin: 0; }
.standings li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid #e9eee9; font-size: 13px; overflow-wrap: anywhere; }
.standings strong { white-space: nowrap; }
@media (max-width: 900px) { .cards { grid-template-columns: repeat(2, 1fr); } .reward-form { grid-template-columns: repeat(2, 1fr); } .participant-check { grid-template-columns: 1fr; } }
@media (max-width: 700px) { .intro { flex-direction: column; align-items: flex-start; padding: 24px; } .stats, .forms, .cards, .reward-form { grid-template-columns: 1fr; } .section-heading { align-items: flex-start; flex-direction: column; } .request { align-items: flex-start; flex-direction: column; } }
</style>
