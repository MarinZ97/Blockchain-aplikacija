# AI dnevnik

## T1 — Postavljanje projekta (22.11.2026.)
- Cilj termina: Odabrati nišu i modul te pripremiti alate i repozitorij za projekt.
- Niša: Klub društvenih igara koji organizira turnire, pobjednicima dodjeljuje bodove i omogućuje igračima zamjenu bodova za nagrade.
- Modul: Nagradna trgovina.
- Najkorisniji prompt (kopiran u cijelosti): Želim napraviti projekt za klub društvenih igara. Organizator bi vodio turnire i nakon potvrde rezultata pobjedniku dodijelio 10 bodova, a igrači bi bodove mogli zamijeniti za nagrade. Pogledaj pravila u AGENTS.md pa mi pomogni razraditi kako se dodjeljuju bodovi, kako aplikacija treba raditi i koje tehnologije trebamo koristiti (Vue, Solidity i Sepolia). Pitaj me jedno po jedno o pravilima koja još nismo odlučili. Prije promjena predloži kratak plan, a nakon svakog koraka reci što je napravljeno i provjereno, te što slijedi. Commit napravi tek kada ti zadam opis.
- Što je AI napravio dobro: Postavio je pet pitanja jedno po jedno i sažeo uloge organizatora i igrača, te pravila za dodjelu bodova i zamjenu za nagrade.
- Što je AI napravio drugačije nego što sam očekivao: U ranijem planiranju predložio je sezone, ligašku ljestvicu, te otkazivanje zahtjeva s povratom bodova. Nisam prihvatio sezone jer su za projekt dovoljni pojedinačni turniri, ljestvicu jer nije potrebna za zamjenu bodova za nagrade, te otkazivanje i povrat jer bi proširili opseg projekta.
- Što sam dodao u AGENTS.md: Naziv, zajednicu i opis projekta i zabilješke o stvarnim AI pogreškama i načinu vođenja dnevnika.
- Provjera: U projektnoj okolini provjereni su `node -v` (`v24.22.3`) i `git --version` (`2.51.2.windows.1`), instalirana je ekstenzija Vue – Official, a repozitorij je povezan s granom `main` na GitHubu.
- Commit: `eac59c3` — `E1 - priprema okoline i opis projekta` (poslan na `main`).

## T1 — Sepolia transakcija i dopuna dnevnika (23.11.2026.)
  - Poslao sam 0,001 Sepolia ETH kolegi i provjerio potvrđenu transakciju na Etherscanu.
  - Moja adresa: `0x63bDe20a078204dE940F29Df303E66E91c2A69a0`
  - Adresa primatelja: `0xb9B45187EA815BBbFa348d93BFB5FE8B33E4CB74`
  - Hash: [`0xa84fe6165f64581a078b27d8c00c2489092e1a95a15eaa05b47ac6de780ee744`](https://sepolia.etherscan.io/tx/0xa84fe6165f64581a078b27d8c00c2489092e1a95a15eaa05b47ac6de780ee744)
  - Broj bloka: `12197432`
  - Nonce: `0`
  - Potrošeni gas: `204600`
  - Cijena gasa: `1,500000017 Gwei`
  - Naknada: `0,0003069000034782 ETH`
  - Provjera naknade: `204600 × 1,500000017 Gwei = 0,0003069000034782 ETH`.
- Commit: 2. commit — `Sepolia transakcija i dopuna dnevnika` (poslan na `main`).

## T2 — AI intervju i prva specifikacija (24.11.2026.)
- **Što sam tražio:** Rekao sam AI-u da mi razradi specifikaciju tokena BOD i nagradne trgovine prema uputama za Etapu 2 te da otvorena pitanja postavlja jedno po jedno.
- **Što je AI vratio:** Dopunio je `docs/SPEC.md` pravilima za turnire, bodove i nagrade, matricom ovlasti i kriterijima prihvaćanja.
- **Što sam provjerio ili ispravio:** Odlučio sam da administrator može ispraviti rezultat samo prije potvrde pobjednika, da se prijave zatvaraju unosom rezultata i da se za rezultat spremaju samo cijeli broj i adresa pobjednika. Potvrdio sam i pravila o modulu, administratorima, cijeni i zalihi nagrada. U nacrtu je bilo još nekoliko detalja koje nisam tražio, pa smo ih maknuli. AI je provjerio da prva verzija SPEC-a ima 32 kriterija, od toga 20 neuspješnih, te matricu bez praznih ćelija.
- **Što sam naučio:** Shvatio sam da odluke poput trenutka kada se zatvaraju prijave trebaju biti zapisane prije pisanja ugovora. Inače bi AI morao nagađati pri izradi koda.

## T2 — Kritika specifikacije (25.11.2026.)
- **Što sam tražio:** U drugom razgovoru rekao sam AI-u da pregleda moj SPEC i kaže mi gdje se pravila ne slažu, što sam možda propustio, gdje bi netko mogao iskoristiti rupu u pravilima i što kasnije neću moći lako provjeriti.
- **Što je AI vratio:** AI mi je dao 13 primjedbi i predložio nove ili popravljene kriterije.
- **Što sam provjerio ili ispravio:** Prošao sam tih 13 primjedbi jednu po jednu i odlučio što prihvaćam. AI je prema tome dopunio SPEC. Neke prijedloge nisam prihvatio jer bi mi previše zakomplicirali projekt.
- **Što sam naučio:** Shvatio sam da pravilo treba napisati dovoljno jasno da ga kasnije mogu provjeriti u testu. Ne trebam prihvatiti svaki AI prijedlog ako mi samo komplicira projekt.

| Nalaz | Odluka | Obrazloženje |
| --- | --- | --- |
| Obična adresa može biti modul | Djelomično prihvaćeno | Modul mora biti objavljen ugovor; vlasnik i dalje provjerava da je to pravi modul. |
| Nije određen raspon rezultata | Prihvaćeno | Rezultat je `uint256`, a 0 je dopušten. |
| Nedostaju neuspješni slučajevi turnira | Prihvaćeno | Dodani su kriteriji za potvrdu bez rezultata, prijavu nakon potvrde i nepostojeći ID. |
| Spaljivanje oslobađa prostor ispod granice | Prihvaćeno | Dodan je kriterij za neuspjelu dodjelu pri 1000 BOD i uspjeh nakon spaljivanja 10 BOD. |
| Dva administratora trebaju potvrditi pobjednika | Odbijeno | Dogovorena je jedna administratorska potvrda; dodatna potvrda proširila bi projekt. |
| Igrač treba dodatno potvrditi preuzimanje | Odbijeno | To bi dodalo korak, a i dalje ne bi dokazalo fizičku predaju. |
| `approve` nije objašnjen | Prihvaćeno | `approve` postavlja dopuštenje, ali `transferFrom` i dalje ne može prenijeti BOD. |

## T3 — Sučelja i ugovor za BOD (6.12.2026.)
- **Što sam tražio:** Rekao sam AI-u da prema SPEC-u napiše dva sučelja i ugovor za BOD, uz oznake kriterija iznad funkcija. Nisam htio da dodaje pravila koja nismo dogovorili.
- **Što je AI vratio:** Napravio je `contracts/ITurnirskiBodovi.sol` i `contracts/TurnirskiBodovi.sol` te popunio sljedivost u SPEC-u. Token koristi OpenZeppelin ERC20 i Ownable, ima 0 decimala i početnu granicu 1000 BOD.
- **Što sam provjerio ili ispravio:** Prva verzija sučelja nije se prevela jer su ERC-20 događaji bili navedeni dvaput. Pregledao sam ispravak: sada dolaze iz `IERC20Metadata`. Ugovor se prvo zvao `Bod.sol`, a zatim sam ga preimenovao u `TurnirskiBodovi.sol`. [Preveo se u Remixu s kompajlerom 0.8.24](slike/E3_TurnirskiBodovi_kompilacija.jpg). U Remix VM-u (Osaka) objavio sam `TurnirskiBodovi` s prvim računom kao vlasnikom i kliknuo K1, K3 i K4. Kod K3 sam dodatno očitao da neuspjeli poziv nije dodao ovlast. U ta tri testa nije bilo razlike između očekivanog i dobivenog. Dogovorili smo i da standardne naslijeđene funkcije `transferOwnership` i `renounceOwnership` mogu ostati.
- **Što sam naučio:** Kad sučelje nasljeđuje ERC-20, ne treba ponovno navoditi njegove događaje. Kod neuspjelog testa nije dovoljno vidjeti poruku greške, trebalo je provjeriti je li stanje ostalo isto.

| Kriterij | Što sam kliknuo | Očekivano | Dobiveno (poruka iz konzole) |
| --- | --- | --- | --- |
| K1 | Objavio `TurnirskiBodovi` u Remix VM-u i pozvao `name`, `symbol`, `decimals`, `granica` i `totalSupply`. | `Bod`, `BOD`, `0`, `1000`, `0`. | Očitanja su vratila `Bod`, `BOD`, `0`, `1000` i `0`; [snimka konzole](slike/E3_K1_naziv_tokena.jpg). |
| K3 | S računa koji nije vlasnik pozvao `postaviAdministratora` i zatim očitao `jeAdministrator`. | Poziv pada s `Nisi vlasnik`; ovlast ostaje `false`. | Konzola: `Reason provided by the contract: "Nisi vlasnik".`; očitanje je `false`. [Snimka konzole](slike/E3_K3_nisi_vlasnik.jpg). |
| K4 | Vlasnik je dodao drugi račun kao administratora; taj račun pozvao je `povecajGranicu(1200)`, a zatim `granica` i `totalSupply`. | Granica je `1200`, a `totalSupply` ostaje `0`. | Konzola: `Transaction mined and execution completed`; očitanja su `1200` i `0`. [Uspješan poziv](slike/E3_K4_uspjeh.jpg), [unesena vrijednost](slike/E3_K4_nova_granica.jpg), [očitana granica](slike/E3_K4_ocitanje.jpg). |

## T4 — Modul i testovi (7.12.2026.)

- **Što sam tražio:** Rekao sam AI-u da po sučelju i SPEC-u napravi modul za turnire i nagrade, bez dodatnih funkcija. Dogovorili smo da commit radimo tek na kraju etape.
- **Što je AI vratio:** Napravio je ugovor modula i testove u Hardhatu. Pitao me od kojeg broja kreću ID-evi, pa sam odabrao 1 i to smo dodali u SPEC.
- **Što sam provjerio ili ispravio:** AI je usporedio testove sa SPEC-om i popravio tri stvari iz prve verzije. Nakon toga ugovori su se preveli, a sva 41 testa su prošla.
- **Što sam naučio:** Nije dovoljno da test samo prođe. Treba pogledati i je li u njemu postavljeno baš ono stanje koje piše u kriteriju.

| Što nije bilo dobro u prvoj verziji | Što smo popravili |
| --- | --- |
| Za K21 AI je koristio račun s 0 BOD, a u SPEC-u piše 4 BOD. | Test sada prvo potroši 6 od 10 BOD, pa pokušava kupnju s preostala 4 BOD. |
| Za K17 AI je cijenu i zalihu provjerio samo kad je nagrada dodana. | Test ih sada provjerava i nakon kupnje i nakon preuzimanja. |
| Za K9 AI je provjerio samo prvi turnir s ID-em 1. | Dodan je i drugi turnir, pa test provjerava da dobije ID 2. |

## T5 — Priprema i lokalna provjera sučelja (8.12.2026.)

- **Što sam tražio:** Rekao sam AI-u da za etapu 5 poveže sučelje s ugovorima i provjeri radi li lokalno.
- **Što je AI vratio:** Napravio je Vue projekt u mapi `frontend/` s Pinijom, Routerom i ethersom. Pripremio je prikaz turnira, bodova, nagrada i zahtjeva te povezivanje s MetaMaskom.
- **Što sam provjerio ili ispravio:** AI je usporedio radnje u sučelju s ugovorima i maknuo nepotreban dodatak iz Vue projekta. Nakon objave ugovora upisali smo njihove javne adrese u `.env.example`, bez privatnog ključa. Sučelje se uspješno izgradilo. Hardhat je prvo zapeo na predmemoriji kompajlera, ali testovi s već prevedenim ugovorima, a zatim i obični `pnpm test`, prošli su: sva 41 testa.
- **Što sam naučio:** Kad test zapne zbog alata, treba provjeriti je li problem u alatu ili kodu. Stvarne pozive smo provjerili nakon objave na Sepoliji.

## T5 — Objava ugovora na Sepoliji (8.12.2026.)

- **Što sam tražio:** Htio sam da u Remixu objavimo ugovore i spojimo ih s mojim MetaMask novčanikom na Sepoliji.
- **Što je AI vratio:** Vodio me kroz odabir tokena i modula, adrese u konstruktoru te pozive `postaviAdministratora` i `postaviModul`. Adrese tokena i modula dodao je u README.
- **Što sam provjerio ili ispravio:** U MetaMasku sam potvrdio objavu oba ugovora i povezivanje. AI je javnim čitanjem na Sepoliji provjerio da je token Bod/BOD s 0 decimala, da je moj račun administrator, da modul sadrži adresu tokena i da token pokazuje baš na objavljeni modul. Remix je prijavio da je automatskoj provjeri na Routescanu isteklo vrijeme, ali ugovori i njihovo stanje postoje na Sepoliji.
- **Što sam naučio:** Adresa tokena mora se zadati pri objavi modula, a token zatim treba povezati s modulom. Taj drugi korak može se napraviti samo jednom, pa adresu treba pažljivo provjeriti prije potvrde.

## T5 — Provjera sučelja na Sepoliji (8.12.2026.)

- **Što sam tražio:** Htio sam da preko Chromea provjerimo radi li aplikacija s MetaMaskom i što se dogodi kad poziv uspije ili padne.
- **Što je AI vratio:** Povezao je moje računalo s objavljenim ugovorima kroz lokalno sučelje. Upisao je naziv „Probni turnir” i pokrenuo otvaranje turnira, transakciju sam potvrdio u MetaMasku.
- **Što sam provjerio ili ispravio:** Sučelje je nakon potvrde prikazalo turnir #1 „Probni turnir”. Pokušaj potvrde pobjednika bez rezultata odbijen je porukom `Rezultat nije unesen`, a turnir je ostao nepotvrđen. Nakon prijave igrača i unosa rezultata 3, potvrda pobjednika dodijelila je [10 BOD](https://sepolia.etherscan.io/tx/0xe920c7a116249e57c79a4dca605a1b858bb7a59389ff9f3ba3df4644ef1c26fd). Dodana je nagrada „proba” s cijenom 6 BOD i zalihom 2; nakon [zahtjeva](https://sepolia.etherscan.io/tx/0xb041c77439567a58baf3078fea6168eb79a3611ea8ff94f37893d6f3d427997d) saldo je 4 BOD, a zaliha 1. [Potvrda preuzimanja](https://sepolia.etherscan.io/tx/0x937bbdf4d3a3249d4d54cf737221876b6a844da0c8855d99e4c2e839d9ea54e6) označila je zahtjev #1 preuzetim. Sve tri transakcije uspjele su na Sepoliji.
- **Što sam naučio:** Prolazak lokalnih testova nije isto što i provjera s novčanikom. U sučelju sam vidio što se dogodi kad poziv padne, a zatim i cijeli postupak od potvrđenog rezultata do preuzimanja nagrade.
