<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useWalletStore } from '@/stores/wallet'

const wallet = useWalletStore()

function promjenaNovcanika() {
  if (wallet.povezano) wallet.spoji()
}

onMounted(() => {
  window.ethereum?.on?.('accountsChanged', promjenaNovcanika)
  window.ethereum?.on?.('chainChanged', promjenaNovcanika)
})

onUnmounted(() => {
  window.ethereum?.removeListener?.('accountsChanged', promjenaNovcanika)
  window.ethereum?.removeListener?.('chainChanged', promjenaNovcanika)
})
</script>

<template>
  <div class="shell">
    <header class="topbar">
      <div>
        <p class="eyebrow">Klub društvenih igara · Sepolia</p>
        <h1>Turnirski bodovi</h1>
      </div>
      <button class="connect" type="button" @click="wallet.spoji">
        {{ wallet.povezano ? wallet.adresa : 'Poveži MetaMask' }}
      </button>
    </header>

    <div v-if="wallet.greska" class="notice error" role="alert">
      <strong>Radnja nije uspjela</strong>
      <span>{{ wallet.greska }}</span>
    </div>
    <div v-if="wallet.transakcija" class="notice success" role="status">
      <strong>Transakcija je potvrđena</strong>
      <a :href="`https://sepolia.etherscan.io/tx/${wallet.transakcija}`" target="_blank" rel="noopener noreferrer">
        Pogledaj na Etherscanu
      </a>
    </div>

    <RouterView />
  </div>
</template>

<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');

:root { font-family: 'DM Sans', sans-serif; color: #152b2a; background: #f5f7f3; font-synthesis: none; }
* { box-sizing: border-box; }
body { margin: 0; }
button, input { font: inherit; }
button { cursor: pointer; }
a { color: #146c64; }
.shell { max-width: 1160px; margin: auto; padding: 28px 28px 64px; }
.topbar { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 26px; }
.eyebrow { margin: 0 0 6px; color: #51716d; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .12em; }
h1, h2, h3 { font-family: 'Space Grotesk', sans-serif; }
h1 { margin: 0; font-size: clamp(30px, 4vw, 46px); letter-spacing: -.05em; }
h2 { margin: 0 0 16px; font-size: 24px; letter-spacing: -.03em; }
h3 { margin: 0 0 6px; font-size: 17px; }
p { line-height: 1.5; }
.connect { max-width: 360px; padding: 12px 18px; border: 0; border-radius: 12px; background: #153f3a; color: white; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notice { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; padding: 13px 16px; border-radius: 12px; margin: 0 0 20px; }
.error { background: #fff0ed; color: #9b3429; }
.success { background: #e6f4ec; color: #19553b; }
@media (max-width: 700px) { .shell { padding: 20px 16px 48px; } .topbar { align-items: flex-start; flex-direction: column; } .connect { max-width: 100%; } }
</style>
