import { defineStore } from 'pinia'
import { ref } from 'vue'
import { BrowserProvider, Contract, isAddress } from 'ethers'
import tokenAbi from '@/abi/token.json'
import modulAbi from '@/abi/modul.json'

const SEPOLIA_CHAIN_ID = 11155111n
const tokenAddress = import.meta.env.VITE_TOKEN_ADDRESS?.trim()
const modulAddress = import.meta.env.VITE_MODUL_ADDRESS?.trim()

function porukaGreske(greska) {
  if (typeof greska?.reason === 'string') return greska.reason
  if (typeof greska?.revert?.args?.[0] === 'string') return greska.revert.args[0]
  if (typeof greska?.info?.error?.message === 'string') return greska.info.error.message
  if (typeof greska?.shortMessage === 'string') return greska.shortMessage
  return greska?.message || 'Radnja nije uspjela.'
}

export const useWalletStore = defineStore('wallet', () => {
  const adresa = ref('')
  const greska = ref('')
  const transakcija = ref('')
  const uTijeku = ref(false)
  const povezano = ref(false)
  let token = null
  let modul = null

  async function spoji() {
    greska.value = ''
    try {
      if (!window.ethereum) throw new Error('MetaMask nije pronađen u pregledniku.')
      if (!isAddress(tokenAddress || '') || !isAddress(modulAddress || '')) {
        throw new Error('Adrese ugovora još nisu unesene u frontend/.env.')
      }

      const provider = new BrowserProvider(window.ethereum)
      await provider.send('eth_requestAccounts', [])
      const mreza = await provider.getNetwork()
      if (mreza.chainId !== SEPOLIA_CHAIN_ID) {
        throw new Error('U MetaMasku odaberi mrežu Sepolia.')
      }

      const signer = await provider.getSigner()
      adresa.value = await signer.getAddress()
      token = new Contract(tokenAddress, tokenAbi, signer)
      modul = new Contract(modulAddress, modulAbi, signer)
      povezano.value = true
    } catch (e) {
      povezano.value = false
      adresa.value = ''
      token = null
      modul = null
      greska.value = porukaGreske(e)
    }
  }

  function ugovori() {
    if (!povezano.value || !token || !modul) throw new Error('Prvo poveži novčanik.')
    return { token, modul }
  }

  async function posalji(poziv) {
    greska.value = ''
    transakcija.value = ''
    uTijeku.value = true
    try {
      const tx = await poziv(ugovori())
      await tx.wait()
      transakcija.value = tx.hash
      return true
    } catch (e) {
      greska.value = porukaGreske(e)
      return false
    } finally {
      uTijeku.value = false
    }
  }

  return { adresa, greska, transakcija, uTijeku, povezano, spoji, ugovori, posalji }
})
