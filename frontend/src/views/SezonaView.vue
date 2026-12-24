<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useWalletStore } from '@/stores/wallet'

const route = useRoute()
const wallet = useWalletStore()
const ucitavanje = ref(false)
const greska = ref('')
const sezona = ref(null)
let zadnjeCitanje = 0

async function ucitajSezonu() {
  const citanje = ++zadnjeCitanje
  const adresaNovcanika = wallet.adresa
  sezona.value = null
  greska.value = ''
  ucitavanje.value = false
  if (!wallet.povezano) return

  ucitavanje.value = true
  try {
    const { token, modul, liga } = wallet.ugovori()
    if (!liga) throw new Error('Ugovor lige nije povezan.')

    const tekstId = String(route.params.id)
    if (!/^\d+$/.test(tekstId) || BigInt(tekstId) === 0n) throw new Error('Sezona ne postoji.')
    const sezonaId = BigInt(tekstId)
    if (sezonaId > await liga.brojSezona()) throw new Error('Sezona ne postoji.')

    const podatak = await liga.dohvatiSezonu(sezonaId)
    const turnirIds = []
    for (let indeks = 0n; indeks < podatak.brojTurnira; indeks++) {
      turnirIds.push(await liga.turnirSezone(sezonaId, indeks))
    }
    const turniri = await Promise.all(turnirIds.map(async (id) => {
      const [turnir, evidentiran] = await Promise.all([
        modul.dohvatiTurnir(id), liga.pobjedaEvidentirana(id),
      ])
      return { id: id.toString(), naziv: turnir.naziv, potvrdjen: turnir.potvrdjen, evidentiran }
    }))

    const adrese = []
    for (let indeks = 0n; indeks < podatak.brojIgraca; indeks++) {
      adrese.push(await liga.igracSezone(sezonaId, indeks))
    }
    const potvrdjeni = turniri.filter((turnir) => turnir.potvrdjen)
    const igraci = await Promise.all(adrese.map(async (adresa) => {
      const [pobjede, bod, prijave] = await Promise.all([
        liga.pobjedeIgraca(sezonaId, adresa),
        token.balanceOf(adresa),
        Promise.all(potvrdjeni.map((turnir) => modul.jeSudionik(BigInt(turnir.id), adresa))),
      ])
      return { adresa, pobjede, bod: bod.toString(), prijave: prijave.filter(Boolean).length }
    }))
    igraci.sort((a, b) => a.pobjede === b.pobjede
      ? a.adresa.toLowerCase().localeCompare(b.adresa.toLowerCase())
      : a.pobjede > b.pobjede ? -1 : 1)
    igraci.forEach((igrac, indeks) => {
      igrac.mjesto = indeks > 0 && igrac.pobjede === igraci[indeks - 1].pobjede
        ? igraci[indeks - 1].mjesto : indeks + 1
      igrac.pobjede = igrac.pobjede.toString()
    })

    if (citanje !== zadnjeCitanje || wallet.adresa !== adresaNovcanika) return
    sezona.value = {
      id: sezonaId.toString(), naziv: podatak.naziv, zakljucena: podatak.zakljucena,
      evidentiranih: podatak.evidentiranih.toString(), turniri, igraci,
      potvrdjenih: potvrdjeni.length,
    }
  } catch (e) {
    if (citanje === zadnjeCitanje) greska.value = e.reason || e.shortMessage || e.message
  } finally {
    if (citanje === zadnjeCitanje) ucitavanje.value = false
  }
}

watch([() => wallet.adresa, () => wallet.povezano, () => route.params.id], ucitajSezonu, { immediate: true })
</script>

<template>
  <main class="season-page">
    <RouterLink class="back-link" to="/">← Natrag na pregled</RouterLink>
    <div v-if="!wallet.povezano" class="empty">Poveži MetaMask na mreži Sepolia za prikaz sezone.</div>
    <p v-else-if="ucitavanje" role="status">Učitavam sezonu...</p>
    <p v-else-if="greska" class="error-box" role="alert">{{ greska }}</p>
    <template v-else-if="sezona">
      <section class="season-heading">
        <div>
          <p class="eyebrow">Liga · sezona #{{ sezona.id }}</p>
          <h2>{{ sezona.naziv }}</h2>
          <p>Poredak za cijelu sezonu računa se prema evidentiranim pobjedama.</p>
        </div>
        <span class="status">{{ sezona.zakljucena ? 'Zaključena' : 'U tijeku' }}</span>
      </section>

      <div class="season-stats">
        <article><span>Turniri u sezoni</span><strong>{{ sezona.turniri.length }}</strong></article>
        <article><span>Potvrđeni turniri</span><strong>{{ sezona.potvrdjenih }}</strong></article>
        <article><span>Pobjede u poretku</span><strong>{{ sezona.evidentiranih }}</strong></article>
      </div>

      <section class="panel">
        <h2>Poredak</h2>
        <p class="explanation">BOD je trenutačni saldo i ne određuje mjesto na ljestvici. Broj prijava pokazuje na koliko je potvrđenih turnira igrač bio prijavljen; ugovor ne bilježi je li svaki turnir stvarno odigrao.</p>
        <div v-if="sezona.igraci.length" class="table-scroll">
          <table>
            <thead><tr><th>Mjesto</th><th>Igrač</th><th>Pobjede</th><th>Prijave na potvrđene turnire</th><th>Trenutačno BOD</th></tr></thead>
            <tbody>
              <tr v-for="igrac in sezona.igraci" :key="igrac.adresa">
                <td>{{ igrac.mjesto }}.</td>
                <td><code>{{ igrac.adresa }}</code></td>
                <td><strong>{{ igrac.pobjede }}</strong></td>
                <td>{{ igrac.prijave }}</td>
                <td>{{ igrac.bod }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else>Još nema evidentiranih pobjeda.</p>
      </section>

      <section class="panel">
        <h2>Turniri u sezoni</h2>
        <ul v-if="sezona.turniri.length" class="tournaments">
          <li v-for="turnir in sezona.turniri" :key="turnir.id">
            <span>Turnir #{{ turnir.id }} · {{ turnir.naziv }}</span>
            <strong>{{ turnir.evidentiran ? 'Pobjeda u poretku' : turnir.potvrdjen ? 'Pobjednik potvrđen' : 'U tijeku' }}</strong>
          </li>
        </ul>
        <p v-else>U sezonu još nije dodan nijedan turnir.</p>
      </section>
    </template>
  </main>
</template>

<style scoped>
.season-page { display: grid; gap: 20px; }
.back-link { font-size: 14px; font-weight: 700; }
.season-heading { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding: 28px; border-radius: 20px; background: #e0eee8; border: 1px solid #cce2d7; }
.season-heading h2 { margin-bottom: 8px; }
.season-heading p:last-child { margin-bottom: 0; color: #46615b; }
.status { flex: 0 0 auto; border-radius: 99px; padding: 8px 12px; background: white; font-size: 13px; font-weight: 700; }
.season-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.season-stats article, .panel { padding: 20px; background: white; border: 1px solid #e1e9e3; border-radius: 16px; }
.season-stats span { display: block; color: #6b8079; font-size: 13px; margin-bottom: 8px; }
.season-stats strong { font-family: 'Space Grotesk', sans-serif; font-size: 26px; }
.explanation { color: #58716a; font-size: 14px; max-width: 760px; }
.table-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; font-size: 14px; }
th, td { padding: 13px 10px; border-bottom: 1px solid #e9eee9; }
th { color: #58716a; font-size: 12px; }
td code { overflow-wrap: anywhere; }
.tournaments { list-style: none; padding: 0; margin: 0; }
.tournaments li { display: flex; justify-content: space-between; gap: 20px; padding: 12px 0; border-top: 1px solid #e9eee9; }
.tournaments strong { white-space: nowrap; }
.error-box { padding: 16px; border-radius: 12px; background: #fff0ed; color: #9b3429; }
@media (max-width: 700px) { .season-heading { flex-direction: column; padding: 22px; } .season-stats { grid-template-columns: 1fr; } .tournaments li { flex-direction: column; gap: 4px; } }
</style>
