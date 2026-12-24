# Turnirski bodovi

Autor: Marin Žunić

JMBAG: 0268033979

Oblik: Online

Aplikacija za klub društvenih igara koji organizira pojedinačne turnire. Organizator prijavljuje sudionike i potvrđuje rezultat pobjednika, a ugovor pobjedniku dodjeljuje 10 BOD. Igrač bodove može potrošiti na nagradu koja je na zalihi. Vue sučelje povezuje se s tokenom, modulom i ligom preko MetaMaska na testnoj mreži Sepolia.

## Proširenje: liga i sezone

Nakon obrane verzije [`etapa-5`](https://github.com/MarinZ97/Blockchain-aplikacija/tree/etapa-5) projekt je proširen ligom. Novi ugovor [TurnirskiBodoviLiga.sol](contracts/TurnirskiBodoviLiga.sol) koristi postojeće adrese tokena i modula: administrator otvara sezonu i dodaje joj turnire prije unosa rezultata, a nakon potvrde pobjednika bilo tko može evidentirati pobjedu u ligi. Poredak broji potvrđene pobjede, pa trošenje BOD-a ne mijenja plasman. Administrator može ukloniti turnir dok pobjednik nije potvrđen. Sezona se može zaključiti kada u njoj ostane barem jedan turnir i svi preostali turniri imaju evidentiranu pobjedu. Pravila i kriteriji su u [SPEC_LIGA.md](docs/SPEC_LIGA.md).

Ugovor lige objavljen je na Sepoliji. Njegova adresa nalazi se u `frontend/.env.example`. Konstruktor lige prima adresu tokena pa adresu modula.

Za provjeru kroz sučelje administrator prvo otvara sezonu i turnir te dodaje turnir sezoni. Zatim prijavljuje igrača, unosi rezultat i potvrđuje pobjednika u postojećem modulu. Nakon toga bilo koji povezani račun može kliknuti „Evidentiraj pobjedu u ligi”. Kada su evidentirani svi turniri, administrator zaključuje sezonu. U dijelu „Provjeri sudionika” moguće je unijeti ID turnira i adresu te bez transakcije provjeriti je li igrač prijavljen.

Iz kartice sezone može se otvoriti zasebna stranica s cijelim poretkom, statusom turnira, brojem prijava na potvrđene turnire i trenutačnim BOD saldom igrača. Broj prijava nije broj stvarno odigranih igara jer ugovor ne sprema taj podatak; plasman i dalje određuju samo pobjede.

## Pokretanje sučelja

Potrebni su Node 24 i MetaMask s odabranom mrežom Sepolia. U mapi `frontend/` kopiraj `.env.example` u `.env`; javne adrese sva tri ugovora već su upisane. Zatim u terminalu otvori mapu `frontend/` i pokreni:

```text
npm install
npm run dev
```

Otvori lokalnu adresu koju Vite ispiše, obično `http://localhost:5173/`, i poveži MetaMask. Ako koristiš pnpm, iz korijena projekta pokreni `pnpm install` pa `pnpm --filter frontend dev`. Gradnja se provjerava naredbom `pnpm --filter frontend build`.

## Ugovori na Sepoliji

Token `TurnirskiBodovi`: [`0xA62a5F93A555cB23a10A700b5b39C30b07Ac849c`](https://sepolia.etherscan.io/address/0xA62a5F93A555cB23a10A700b5b39C30b07Ac849c).

Modul `TurnirskiBodoviModul`: [`0x28b05A322CB2e3C3cb348E0A6a69e7e5F6BC194B`](https://sepolia.etherscan.io/address/0x28b05A322CB2e3C3cb348E0A6a69e7e5F6BC194B).

Liga `TurnirskiBodoviLiga`: [`0x1bbf4365606C33b53Fc250a8aEE5B0e4ccC3375b`](https://sepolia.etherscan.io/address/0x1bbf4365606C33b53Fc250a8aEE5B0e4ccC3375b). [Cijeli postupak provjere kroz sučelje](docs/PROVJERA_LIGE.md) sadrži poveznice na Sepolia transakcije od otvaranja sezone do njezina zaključivanja.

Modul je objavljen s adresom gore navedenog tokena. Vlasnik `0x63bDe20a078204dE940F29Df303E66E91c2A69a0` dodao je svoj račun kao administratora i povezao modul s tokenom.

Modul na Sepoliji objavio sam u verziji projekta [`etapa-5`](https://github.com/MarinZ97/Blockchain-aplikacija/tree/etapa-5/contracts). U toj verziji `potvrdiPobjednika` prvo poziva token pa bilježi potvrdu turnira, a `zatraziNagradu` prvo troši BOD pa smanjuje zalihu i zapisuje zahtjev. U [sadašnjem kodu modula](contracts/TurnirskiBodoviModul.sol) redoslijed sam promijenio: prvo se ažurira stanje modula, pa se poziva token. Modul nisam ponovno objavio, zato se na Sepoliji i dalje izvršava verzija iz `etapa-5`. Ako poziv tokenu ne uspije, cijela se transakcija poništava.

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

Hardhat prevodi Solidity 0.8.24. Testovi u `test/` pokrivaju kriterije K1–K41 iz `docs/SPEC.md` i L1–L15 iz `docs/SPEC_LIGA.md`. Za lokalne testove ne treba novčanik ni Sepolia ETH.

## Kratki osvrt

Shvatio sam koliko je važno unaprijed napisati jasna pravila, posebno tko smije potvrditi pobjednika, kada se zatvaraju prijave i što se dogodi s bodovima nakon zahtjeva za nagradu. Testovi su mi pomogli provjeriti da kod radi onako kako piše u SPEC-u, uključujući slučajeve koji trebaju pasti. Sljedeći put bih ranije složio jednostavno sučelje, jer se tek tada može jasno vidjeti što korisnik treba napraviti i kakvu poruku dobije kad pogriješi.
