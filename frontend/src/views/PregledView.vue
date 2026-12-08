<script setup>
import { ref, watch } from 'vue'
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

const nazivTurnira = ref('')
const prijava = ref({ turnirId: '', adresa: '' })
const rezultat = ref({ turnirId: '', pobjednik: '', vrijednost: '' })
const potvrdaTurnira = ref('')
const novaNagrada = ref({ naziv: '', cijena: '', zaliha: '' })

function broj(tekst) {
  if (!/^\d+$/.test(String(tekst))) throw new Error('Unesi nenegativan cijeli broj.')
  return BigInt(tekst)
}

async function osvjezi() {
  if (!wallet.povezano) return
  ucitavanje.value = true
  try {
    const { token, modul } = wallet.ugovori()
    const [bodovi, supply, limit, jeAdmin, brojTurnira, brojNagrada, brojZahtjeva] = await Promise.all([
      token.balanceOf(wallet.adresa), token.totalSupply(), token.granica(),
      token.jeAdministrator(wallet.adresa), modul.brojTurnira(),
      modul.brojNagrada(), modul.brojZahtjeva(),
    ])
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

watch(() => wallet.adresa, osvjezi, { immediate: true })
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

      <div class="section-heading">
        <h2>Turniri</h2>
        <button class="subtle" type="button" :disabled="ucitavanje" @click="osvjezi">Osvježi podatke</button>
      </div>
      <div v-if="turniri.length" class="cards">
        <article v-for="turnir in turniri" :key="turnir.id" class="card">
          <div class="card-top"><span class="pill">Turnir #{{ turnir.id }}</span><span>{{ turnir.potvrdjen ? 'Potvrđen' : 'U tijeku' }}</span></div>
          <h3>{{ turnir.naziv }}</h3>
          <p v-if="turnir.pobjednik !== '0x0000000000000000000000000000000000000000'" class="small">
            Pobjednik: {{ turnir.pobjednik }}<br>Rezultat: {{ turnir.rezultat }}
          </p>
          <p v-else class="small">Rezultat još nije unesen.</p>
        </article>
      </div>
      <p v-else class="empty">Još nema turnira.</p>

      <section class="panel">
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

      <section class="panel">
        <div class="section-heading"><h2>Za organizatora</h2><span class="hint">Objava nagrade i potvrda preuzimanja.</span></div>
        <form class="reward-form" @submit.prevent="posalji(({ modul }) => modul.dodajNagradu(novaNagrada.naziv, broj(novaNagrada.cijena), broj(novaNagrada.zaliha)))">
          <label>Naziv nagrade <input v-model="novaNagrada.naziv" required placeholder="npr. Društvena igra"></label>
          <label>Cijena u BOD <input v-model="novaNagrada.cijena" required inputmode="numeric" placeholder="6"></label>
          <label>Zaliha <input v-model="novaNagrada.zaliha" required inputmode="numeric" placeholder="2"></label>
          <button :disabled="wallet.uTijeku">Dodaj nagradu</button>
        </form>
      </section>

      <div class="section-heading"><h2>Zahtjevi za nagrade</h2></div>
      <div v-if="zahtjevi.length" class="requests">
        <article v-for="zahtjev in zahtjevi" :key="zahtjev.id" class="request">
          <div><strong>Zahtjev #{{ zahtjev.id }}</strong><p class="small">Nagrada #{{ zahtjev.nagradaId }} · {{ zahtjev.igrac }}</p></div>
          <span v-if="zahtjev.preuzeto" class="pill">Preuzeto</span>
          <button v-else :disabled="wallet.uTijeku" @click="posalji(({ modul }) => modul.potvrdiPreuzimanje(BigInt(zahtjev.id)))">Potvrdi preuzimanje</button>
        </article>
      </div>
      <p v-else class="empty">Još nema zahtjeva.</p>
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
.reward-form label { margin: 0; }
.reward-form button { min-height: 41px; }
.requests { display: grid; gap: 10px; }
.request { display: flex; justify-content: space-between; align-items: center; gap: 18px; padding: 15px 20px; }
.request p { margin: 4px 0 0; }
@media (max-width: 900px) { .cards { grid-template-columns: repeat(2, 1fr); } .reward-form { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 700px) { .intro { flex-direction: column; align-items: flex-start; padding: 24px; } .stats, .forms, .cards, .reward-form { grid-template-columns: 1fr; } .section-heading { align-items: flex-start; flex-direction: column; } .request { align-items: flex-start; flex-direction: column; } }
</style>
