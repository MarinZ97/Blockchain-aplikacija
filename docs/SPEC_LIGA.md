# Proširenje: liga i sezone

Ovaj dokument opisuje nadogradnju projekta „Turnirski bodovi”. Pravila iz [SPEC.md](SPEC.md) za token, turnire i nagradnu trgovinu i dalje vrijede. Oznaka `etapa-5` čuva obranjenu verziju.

## Opis

Liga okuplja više turnira u sezonu. Svaka potvrđena pobjeda na turniru donosi jednu pobjedu u sezonskom poretku nakon zasebnog evidentiranja. Poredak se vodi odvojeno od BOD tokena jer igrač BOD može potrošiti na nagradu. Sezona se može zaključiti kada u njoj ostane barem jedan turnir i sve njegove pobjede budu evidentirane.

## Uloge i odluke

| Radnja | Administrator tokena | Ostali |
| --- | --- | --- |
| Otvori sezonu | Da | Ne |
| Dodaj turnir sezoni | Da | Ne |
| Ukloni nepotvrđeni turnir iz sezone | Da | Ne |
| Evidentiraj potvrđenu pobjedu | Da | Da |
| Zaključi sezonu | Da | Ne |
| Čitaj sezone i poredak | Da | Da |
| Provjeri prijavu pojedine adrese na turnir | Da | Da |

- Novi ugovor pri objavi prima adrese postojećeg tokena i modula te provjerava da token pokazuje na taj modul. Ovlasti čita iz postojećeg tokena.
- ID sezone počinje od 1. Sezona ima naziv, popis turnira i oznaku je li zaključena.
- Jedan turnir pripada najviše jednoj sezoni. Administrator ga dodaje prije unosa rezultata. Već potvrđeni turniri iz stare verzije ne upisuju se naknadno u sezonu.
- Administrator može ukloniti turnir iz otvorene sezone dok pobjednik nije potvrđen, čak i ako je rezultat već unesen. Uklonjeni turnir više ne pripada sezoni i ne broji se pri zaključivanju. Potvrđena pobjeda ne može se ukloniti.
- Nakon potvrde pobjednika u postojećem modulu, bilo tko može zasebnom transakcijom evidentirati pobjedu u ligi. Ugovor sam provjerava potvrdu i pobjednika. Isti se turnir evidentira samo jednom.
- Svaka evidentirana pobjeda vrijedi 1. U poretku su samo igrači s barem jednom evidentiranom pobjedom; sudionici s 0 pobjeda nisu na ljestvici. Pobjede jednakog broja dijele plasman; sučelje ih može prikazati u stalnom redoslijedu po adresi.
- Sezona se zaključuje tek kada u njoj ostane barem jedan turnir i svi preostali turniri imaju evidentiranu pobjedu. Ako se uklone svi turniri, ostaje otvorena dok administrator ne doda novi turnir. Nakon zaključivanja poredak se više ne mijenja.
- Trošenje ili spaljivanje BOD tokena ne mijenja broj pobjeda.
- Sučelje može provjeriti je li upisana adresa prijavljena na zadani turnir pozivom postojeće javne funkcije `jeSudionik`. To je čitanje bez transakcije; puni popis sudionika nije dostupan. Provjeru pozitivnog i negativnog odgovora pokriva K9 u [SPEC.md](SPEC.md).

## Funkcije i poruke greške

| Funkcija | Tko poziva | Ulaz i učinak | Odbijanje |
| --- | --- | --- | --- |
| `otvoriSezonu` | Administrator | Naziv; otvara novu sezonu | `Nisi administrator`, `Naziv sezone je obavezan` |
| `dodajTurnir` | Administrator | ID sezone i turnira; povezuje turnir sa sezonom | `Nisi administrator`, `Sezona ne postoji`, `Sezona je zakljucena`, `Turnir ne postoji`, `Turnir je vec u sezoni`, `Turnir vec ima rezultat` |
| `ukloniTurnir` | Administrator | ID sezone i turnira; uklanja nepotvrđeni turnir iz sezone | `Nisi administrator`, `Sezona ne postoji`, `Sezona je zakljucena`, `Turnir nije u sezoni`, `Pobjednik je vec potvrdjen` |
| `evidentirajPobjedu` | Svatko | ID turnira; čita potvrđenog pobjednika i povećava mu broj pobjeda | `Turnir nije u sezoni`, `Sezona je zakljucena`, `Pobjeda je vec evidentirana`, `Pobjednik nije potvrdjen` |
| `zakljuciSezonu` | Administrator | ID sezone; zaključava poredak | `Nisi administrator`, `Sezona ne postoji`, `Sezona je zakljucena`, `Sezona nema turnira`, `Nisu evidentirani svi turniri` |
| `dohvatiSezonu`, `turnirSezone`, `igracSezone`, `pobjedeIgraca` | Svatko | Čitanje naziva, stanja, popisa i pobjeda; indeksi popisa počinju od 0 | `Sezona ne postoji`, a za nepostojeći indeks `Turnir nije u sezoni` ili `Igrac nije u sezoni` |
| `brojSezona`, `sezonaTurnira`, `pobjedaEvidentirana` | Svatko | Čitanje broja sezona i statusa turnira | Nema dodatnog odbijanja; za nepridruženi turnir vraća 0 ili `false` |

Konstruktor odbija neobjavljenu adresu s `Neispravna adresa ugovora` i nepovezani par s `Token nije povezan s modulom`.

## Podaci na lancu

Naziv i stanje sezone, ID-evi dodanih turnira, položaj turnira u popisu, brojevi evidentiranih turnira i pobjeda po adresi, popis adresa s barem jednom pobjedom te oznaka da je pojedini turnir evidentiran. Puni rezultat, prijave i BOD saldo ostaju u postojećim ugovorima. Osobni podaci igrača ne spremaju se.

## Kriteriji prihvaćanja

- **L1:** Zadano token i modul su povezani, kada se objavi ugovor lige s njihovim adresama, tada ugovor čita isti modul; kada je neka adresa bez koda, pada s `Neispravna adresa ugovora`, a kada token pokazuje na drugi modul, pada s `Token nije povezan s modulom`.
- **L2:** Zadano postoji administrator, kada otvori sezonu naziva „Zima”, tada nastaje sezona #1 s 0 turnira; kada to pokuša drugi račun, pada s `Nisi administrator`; prazan naziv pada s `Naziv sezone je obavezan`.
- **L3:** Zadano sezona je otvorena i turnir nema rezultat, kada administrator doda turnir, tada se vidi u sezoni; nepostojeći turnir pada s `Turnir ne postoji`, ponovljeno dodavanje s `Turnir je vec u sezoni`, a turnir s unesenim rezultatom s `Turnir vec ima rezultat`.
- **L4:** Zadano turnir pripada sezoni, kada pobjednik još nije potvrđen, evidentiranje pada s `Pobjednik nije potvrdjen` i ne mijenja poredak; nakon potvrde isti poziv uspijeva i pobjednik ima jednu pobjedu.
- **L5:** Zadano pobjeda turnira već je evidentirana, kada bilo tko pokuša ponovno, tada pada s `Pobjeda je vec evidentirana` i broj pobjeda ostaje isti.
- **L6:** Zadano dva turnira sezone imaju istog pobjednika, treći drugog, a prijavljeni sudionik nema pobjedu, kada se pobjede evidentiraju, tada prvi pobjednik ima 2 pobjede, drugi 1, svaki je u poretku jednom, a sudionik bez pobjede nije u poretku.
- **L7:** Zadano sezona nema turnira ili su svi njezini turniri uklonjeni, kada administrator pokuša zaključiti, tada pada s `Sezona nema turnira` i ostaje otvorena; kada jedan od dodanih turnira nije evidentiran, pada s `Nisu evidentirani svi turniri`; nakon evidentiranja svih preostalih pobjeda zaključivanje uspijeva.
- **L8:** Zadano sezona je zaključena, kada administrator pokuša dodati turnir ili bilo tko evidentirati pobjedu, tada pozivi padaju s `Sezona je zakljucena` i poredak ostaje isti.
- **L9:** Zadano postoje sezone i igrači, kada bilo tko čita podatke, tada dobiva naziv, broj turnira, broj evidentiranih, pobjede i pripadnost turnira; nepostojeća sezona pada s `Sezona ne postoji`, a nepostojeći indeks s `Turnir nije u sezoni` ili `Igrac nije u sezoni`.
- **L10:** Zadano postoje dvije otvorene sezone, kada administrator pokuša isti turnir dodati drugoj, tada poziv pada s `Turnir je vec u sezoni` i turnir ostaje u prvoj.
- **L11:** Zadano igrač ima pobjedu u ligi i BOD saldo, kada zatraži nagradu i BOD se spali, tada broj pobjeda ostaje nepromijenjen.
- **L12:** Zadano je potvrđen pobjednik turnira u sezoni, kada poziv za evidentiranje pošalje običan igrač, tada uspijeva; kada neadministrator pokuša otvoriti ili zaključiti sezonu, pada s `Nisi administrator`.
- **L13:** Zadano administrator je otvorio sezonu, kada mu vlasnik tokena ukloni ovlast pa pokuša dodati turnir ili zaključiti sezonu, tada oba poziva padaju s `Nisi administrator`, a stanje sezone ostaje isto.
- **L14:** Zadano otvorena sezona ima dovršen i nedovršen turnir, kada administrator ukloni nedovršeni turnir prije potvrde pobjednika, tada turnir više ne pripada sezoni, preostali turnir ostaje u popisu i sezona se može zaključiti nakon evidentiranja njegove pobjede.
- **L15:** Zadano je turnir dodan sezoni, kada ga neadministrator pokuša ukloniti, tada pada s `Nisi administrator`; turnir iz druge sezone pada s `Turnir nije u sezoni`, a turnir s potvrđenim pobjednikom pada s `Pobjednik je vec potvrdjen`, bez promjene pripadnosti i poretka.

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
| L14 | `L14: administrator uklanja nepotvrdeni turnir i zakljucuje sezonu` |
| L15 | `L15: neovlasteno uklanjanje i potvrdeni pobjednik cuvaju stanje` |
