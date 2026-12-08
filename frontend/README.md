# Sučelje projekta Turnirski bodovi

Vue 3, Pinia, Router, Vite i ethers v6. Radi s ugovorima na mreži Sepolia.

1. U ovoj mapi kopiraj `.env.example` u `.env`; javne adrese objavljenih ugovora već su upisane u primjer.
2. U korijenu repozitorija pokreni `pnpm install`.
3. Pokreni `pnpm --filter frontend dev` i otvori adresu koju Vite ispiše.
4. U MetaMasku odaberi Sepoliju i poveži novčanik.

Provjera gradnje: `pnpm --filter frontend build`. Privatni ključ nije potreban u datotekama projekta; transakcije se potvrđuju u MetaMasku.
