# Proširenje: liga i sezone

Ovaj dokument opisuje nadogradnju projekta „Turnirski bodovi”. Pravila iz [SPEC.md](SPEC.md) za token, turnire i nagradnu trgovinu i dalje vrijede. Oznaka `etapa-5` čuva obranjenu verziju.

## Opis

Liga okuplja više turnira u sezonu. Svaka potvrđena pobjeda na turniru donosi jednu pobjedu u sezonskom poretku. Poredak se vodi odvojeno od BOD tokena jer igrač BOD može potrošiti na nagradu. Sezona se može zaključiti kada su evidentirani svi njezini turniri.

## Uloge i odluke

| Radnja | Administrator tokena | Ostali |
| --- | --- | --- |
| Otvori sezonu | Da | Ne |
| Dodaj turnir sezoni | Da | Ne |
| Evidentiraj potvrđenu pobjedu | Da | Da |
| Zaključi sezonu | Da | Ne |
| Čitaj sezone i poredak | Da | Da |

- Novi ugovor pri objavi prima adrese postojećeg tokena i modula te provjerava da token pokazuje na taj modul. Ovlasti čita iz postojećeg tokena.
- ID sezone počinje od 1. Sezona ima naziv, popis turnira i oznaku je li zaključena.
- Jedan turnir pripada najviše jednoj sezoni. Administrator ga dodaje prije unosa rezultata. Već potvrđeni turniri iz stare verzije ne upisuju se naknadno u sezonu.
- Nakon potvrde pobjednika u postojećem modulu, bilo tko može zasebnom transakcijom evidentirati pobjedu u ligi. Ugovor sam provjerava potvrdu i pobjednika. Isti se turnir evidentira samo jednom.
- Svaka evidentirana pobjeda vrijedi 1. Pobjede jednakog broja dijele plasman; sučelje ih može prikazati u stalnom redoslijedu po adresi.
- Sezona se zaključuje tek kada ima barem jedan turnir i svi dodani turniri imaju evidentiranu pobjedu. Nakon toga se poredak više ne mijenja.
- Trošenje ili spaljivanje BOD tokena ne mijenja broj pobjeda.

## Funkcije i poruke greške

| Funkcija | Tko poziva | Ulaz i učinak | Odbijanje |
| --- | --- | --- | --- |
| `otvoriSezonu` | Administrator | Naziv; otvara novu sezonu | `Nisi administrator`, `Naziv sezone je obavezan` |
| `dodajTurnir` | Administrator | ID sezone i turnira; povezuje turnir sa sezonom | `Nisi administrator`, `Sezona ne postoji`, `Sezona je zakljucena`, `Turnir ne postoji`, `Turnir je vec u sezoni`, `Turnir vec ima rezultat` |
| `evidentirajPobjedu` | Svatko | ID turnira; čita potvrđenog pobjednika i povećava mu broj pobjeda | `Turnir nije u sezoni`, `Sezona je zakljucena`, `Pobjeda je vec evidentirana`, `Pobjednik nije potvrdjen` |
| `zakljuciSezonu` | Administrator | ID sezone; zaključava poredak | `Nisi administrator`, `Sezona ne postoji`, `Sezona je zakljucena`, `Sezona nema turnira`, `Nisu evidentirani svi turniri` |
| `dohvatiSezonu`, `turnirSezone`, `igracSezone`, `pobjedeIgraca` | Svatko | Čitanje naziva, stanja, popisa i pobjeda; indeksi popisa počinju od 0 | `Sezona ne postoji`, a za nepostojeći indeks `Turnir nije u sezoni` ili `Igrac nije u sezoni` |
| `brojSezona`, `sezonaTurnira`, `pobjedaEvidentirana` | Svatko | Čitanje broja sezona i statusa turnira | Nema dodatnog odbijanja; za nepridruženi turnir vraća 0 ili `false` |

Konstruktor odbija neobjavljenu adresu s `Neispravna adresa ugovora` i nepovezani par s `Token nije povezan s modulom`.

## Podaci na lancu

Naziv i stanje sezone, ID-evi dodanih turnira, brojevi evidentiranih turnira i pobjeda po adresi, popis adresa s barem jednom pobjedom te oznaka da je pojedini turnir evidentiran. Puni rezultat, prijave i BOD saldo ostaju u postojećim ugovorima. Osobni podaci igrača ne spremaju se.

## Kriteriji prihvaćanja

- **L1:** Zadano token i modul su povezani, kada se objavi ugovor lige s njihovim adresama, tada ugovor čita isti modul; kada je neka adresa bez koda, pada s `Neispravna adresa ugovora`, a kada token pokazuje na drugi modul, pada s `Token nije povezan s modulom`.
- **L2:** Zadano postoji administrator, kada otvori sezonu naziva „Zima”, tada nastaje sezona #1 s 0 turnira; kada to pokuša drugi račun, pada s `Nisi administrator`; prazan naziv pada s `Naziv sezone je obavezan`.
- **L3:** Zadano sezona je otvorena i turnir nema rezultat, kada administrator doda turnir, tada se vidi u sezoni; nepostojeći turnir pada s `Turnir ne postoji`, ponovljeno dodavanje s `Turnir je vec u sezoni`, a turnir s unesenim rezultatom s `Turnir vec ima rezultat`.
- **L4:** Zadano turnir pripada sezoni, kada pobjednik još nije potvrđen, evidentiranje pada s `Pobjednik nije potvrdjen` i ne mijenja poredak; nakon potvrde isti poziv uspijeva i pobjednik ima jednu pobjedu.
- **L5:** Zadano pobjeda turnira već je evidentirana, kada bilo tko pokuša ponovno, tada pada s `Pobjeda je vec evidentirana` i broj pobjeda ostaje isti.
- **L6:** Zadano dva turnira sezone imaju istog pobjednika, a treći drugog, kada se evidentiraju, tada prvi ima 2 pobjede, drugi 1; svaki igrač u popisu je jednom.
- **L7:** Zadano sezona nema turnira, kada administrator pokuša zaključiti, tada pada s `Sezona nema turnira`; kada jedan od dodanih turnira nije evidentiran, pada s `Nisu evidentirani svi turniri`; nakon evidentiranja svih zaključivanje uspijeva.
- **L8:** Zadano sezona je zaključena, kada administrator pokuša dodati turnir ili bilo tko evidentirati pobjedu, tada pozivi padaju s `Sezona je zakljucena` i poredak ostaje isti.
- **L9:** Zadano postoje sezone i igrači, kada bilo tko čita podatke, tada dobiva naziv, broj turnira, broj evidentiranih, pobjede i pripadnost turnira; nepostojeća sezona pada s `Sezona ne postoji`, a nepostojeći indeks s `Turnir nije u sezoni` ili `Igrac nije u sezoni`.
- **L10:** Zadano postoje dvije otvorene sezone, kada administrator pokuša isti turnir dodati drugoj, tada poziv pada s `Turnir je vec u sezoni` i turnir ostaje u prvoj.
- **L11:** Zadano igrač ima pobjedu u ligi i BOD saldo, kada zatraži nagradu i BOD se spali, tada broj pobjeda ostaje nepromijenjen.
- **L12:** Zadano je potvrđen pobjednik turnira u sezoni, kada poziv za evidentiranje pošalje običan igrač, tada uspijeva; kada neadministrator pokuša otvoriti ili zaključiti sezonu, pada s `Nisi administrator`.
- **L13:** Zadano administrator je otvorio sezonu, kada mu vlasnik tokena ukloni ovlast pa pokuša dodati turnir ili zaključiti sezonu, tada oba poziva padaju s `Nisi administrator`, a stanje sezone ostaje isto.

## Izvan opsega

Vrijeme početka i kraja sezone, dodatni ligaški tokeni, automatska isplata sezonskih nagrada, promjena već potvrđenih rezultata i automatsko evidentiranje u istoj transakciji s potvrdom turnira.

## Sljedivost

| Kriterij | Test u [TurnirskiBodoviLiga.ts](../test/TurnirskiBodoviLiga.ts) |
| --- | --- |
| L1 | `L1: liga prihvaca povezani par ugovora i odbija neispravne adrese` |
| L2 | `L2: administrator otvara sezonu, a neadministrator i prazan naziv se odbijaju` |
| L3 | `L3: administrator dodaje turnir prije rezultata, a neispravni pozivi padaju` |
| L4 | `L4: potvrdena pobjeda donosi jednu ligasku pobjedu, a nepotvrdena nijednu` |
| L5 | `L5: isti turnir ne moze dvaput povecati poredak` |
| L6 | `L6: dvije pobjede istog igraca i jedna drugog daju poredak 2 prema 1` |
| L7 | `L7: sezona se zakljucuje tek kad su evidentirani svi njezini turniri` |
| L8 | `L8: zakljucena sezona ne prima nove turnire ni promjene poretka` |
| L9 | `L9: javna citanja vracaju stanje, a pogresni ID-evi i indeksi padaju` |
| L10 | `L10: jedan turnir ne moze pripadati dvjema sezonama` |
| L11 | `L11: trosenje BOD za nagradu ne mijenja ligaske pobjede` |
| L12 | `L12: igrac moze evidentirati, ali ne moze otvoriti ni zakljuciti sezonu` |
| L13 | `L13: uklonjeni administrator vise ne moze upravljati ligom` |
