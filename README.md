# Turnirski bodovi

Autor: Marin Žunić

JMBAG: 0268033979

Oblik: Online

Aplikacija za klub društvenih igara koji organizira pojedinačne turnire. Organizator prijavljuje sudionike i potvrđuje rezultat pobjednika, a ugovor pobjedniku dodjeljuje 10 BOD. Igrač bodove može potrošiti na nagradu koja je na zalihi. Vue sučelje povezuje se s tokenom i modulom preko MetaMaska na testnoj mreži Sepolia.

## Pokretanje sučelja

Potrebni su Node 24 i MetaMask s odabranom mrežom Sepolia. U mapi `frontend/` kopiraj `.env.example` u `.env`, javne adrese ugovora već su upisane. Zatim u terminalu otvori mapu `frontend/` i pokreni:

```text
npm install
npm run dev
```

Otvori lokalnu adresu koju Vite ispiše, obično `http://localhost:5173/`, i poveži MetaMask. Ako koristiš pnpm, iz korijena projekta pokreni `pnpm install` pa `pnpm --filter frontend dev`. Gradnja se provjerava naredbom `pnpm --filter frontend build`.

## Ugovori na Sepoliji

Token `TurnirskiBodovi`: [`0xA62a5F93A555cB23a10A700b5b39C30b07Ac849c`](https://sepolia.etherscan.io/address/0xA62a5F93A555cB23a10A700b5b39C30b07Ac849c).

Modul `TurnirskiBodoviModul`: [`0x28b05A322CB2e3C3cb348E0A6a69e7e5F6BC194B`](https://sepolia.etherscan.io/address/0x28b05A322CB2e3C3cb348E0A6a69e7e5F6BC194B).

Modul je objavljen s adresom gore navedenog tokena. Vlasnik `0x63bDe20a078204dE940F29Df303E66E91c2A69a0` dodao je svoj račun kao administratora i povezao modul s tokenom.

Provjera kroz sučelje na Sepoliji: [dodjela 10 BOD pobjedniku](https://sepolia.etherscan.io/tx/0xe920c7a116249e57c79a4dca605a1b858bb7a59389ff9f3ba3df4644ef1c26fd), [zamjena 6 BOD za nagradu](https://sepolia.etherscan.io/tx/0xb041c77439567a58baf3078fea6168eb79a3611ea8ff94f37893d6f3d427997d) i [potvrda preuzimanja](https://sepolia.etherscan.io/tx/0x937bbdf4d3a3249d4d54cf737221876b6a844da0c8855d99e4c2e839d9ea54e6).

## Provjera alata (Etapa 1)

```text
> node -v
v24.22.3
> git --version
git version 2.51.2.windows.1
```

## Lokalna provjera ugovora (Etapa 4)

U mapi projekta, uz Node 24 i pnpm 11:

```text
pnpm install --frozen-lockfile
pnpm compile
pnpm test
pnpm typecheck
```

Hardhat prevodi Solidity 0.8.24. Testovi u `test/` pokrivaju kriterije K1–K41 iz `docs/SPEC.md`. Za lokalne testove ne treba novčanik ni Sepolia ETH.

## Kratki osvrt

Shvatio sam koliko je važno unaprijed napisati jasna pravila, posebno tko smije potvrditi pobjednika, kada se zatvaraju prijave i što se dogodi s bodovima nakon zahtjeva za nagradu. Testovi su mi pomogli provjeriti da kod radi onako kako piše u SPEC-u, uključujući slučajeve koji trebaju pasti. Sljedeći put bih ranije složio jednostavno sučelje, jer se tek tada može jasno vidjeti što korisnik treba napraviti i kakvu poruku dobije kad pogriješi.
