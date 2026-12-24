# Provjera lige na Sepoliji

Provjerio sam cijeli postupak kroz lokalno Vue sučelje i MetaMask. Koristio sam administratorski račun `0x63bDe20a078204dE940F29Df303E66E91c2A69a0` i ugovore čije su adrese u [README-u](../README.md#ugovori-na-sepoliji).

| Korak u sučelju | Što se prikazalo | Transakcija |
| --- | --- | --- |
| Otvori „Probnu sezonu” | Sezona #1, u tijeku, 0 turnira | [Sepolia](https://sepolia.etherscan.io/tx/0x8ad9eb68ce362eb39ba19fdaaaf4e4db7dfc5e4a974d67e64b4f0db986899330) |
| Otvori „Liga probni turnir” | Turnir #5 bez rezultata | [Sepolia](https://sepolia.etherscan.io/tx/0xef6915d1e5dd9dc41ff47d2104b53385d8572b60187623ddd8090e16ba906f55) |
| Dodaj turnir #5 sezoni #1 | U sezoni piše `0 / 1` evidentiranih turnira | [Sepolia](https://sepolia.etherscan.io/tx/0x3752a155570651d84dd9dea7b8a02f9fba4fdec6e5b8e5458b395b697b66ad6d) |
| Prijavi igrača na turnir #5 | Prijava je potvrđena | [Sepolia](https://sepolia.etherscan.io/tx/0x4bb721d7a861c28089d76af67f54d9f49b8d99d22fa572594b78ae933718ba79) |
| Unesi rezultat `3` za prijavljenog igrača | Turnir #5 prikazuje rezultat 3 i adresu pobjednika | [Sepolia](https://sepolia.etherscan.io/tx/0xbff67da12316d5e1e094ca4402aa7e170969aea5685ca7af8baafa4e515f3a7a) |
| Potvrdi pobjednika | Turnir je potvrđen; saldo igrača porastao je s 14 na 24 BOD | [Sepolia](https://sepolia.etherscan.io/tx/0x4283de235f2e55538e71b44659baed39467ad8244dc2a2b3f265b0faa6b0e102) |
| Evidentiraj pobjedu u ligi | Sezona prikazuje `1 / 1`, a pobjednik ima jednu pobjedu u poretku | [Sepolia](https://sepolia.etherscan.io/tx/0xef0d1c6261319064ad896b39417d47f39953c065a0ca4814cdb890cd450ddc6e) |
| Zaključi sezonu | Sezona #1 prikazuje „Zaključena”; poredak i dalje pokazuje jednu pobjedu | [Sepolia](https://sepolia.etherscan.io/tx/0xddb27eaf87ae13cf04decffbf56e2be3d01c9b30c679ec53633302dfaca5cc1e) |

Na Blockscoutu svih osam transakcija ima status `Success`. MetaMask ih je poslao preko ugovora `DelegationManager`, pa se on prikazuje kao izravni primatelj. U zapisima se vide [otvaranje sezone #1](https://eth-sepolia.blockscout.com/tx/0x8ad9eb68ce362eb39ba19fdaaaf4e4db7dfc5e4a974d67e64b4f0db986899330?tab=logs), [evidentiranje pobjede za turnir #5](https://eth-sepolia.blockscout.com/tx/0xef0d1c6261319064ad896b39417d47f39953c065a0ca4814cdb890cd450ddc6e?tab=logs) i [zaključivanje sezone #1](https://eth-sepolia.blockscout.com/tx/0xddb27eaf87ae13cf04decffbf56e2be3d01c9b30c679ec53633302dfaca5cc1e?tab=logs). Etherscan za novije transakcije može privremeno prikazivati `Indexing`.

Provjerio sam i obrazac „Provjeri sudionika”, bez transakcije: za turnir #1 administratorska adresa prikazana je kao prijavljena, a adresa `0x5Aee183e1f72Bc0A27747923105Bd192cF95A841` kao neprijavljena. Ovlasti običnog igrača i neuspješni slučajevi lige provjereni su lokalnim testovima u [TurnirskiBodoviLiga.ts](../test/TurnirskiBodoviLiga.ts).

## Prikaz s dva računa

U lokalnom sučelju administratorski račun `0x63bDe20a078204dE940F29Df303E66E91c2A69a0` vidi upravljanje ligom, turnirima i nagradama. S igračkim računom `0x5Aee183e1f72Bc0A27747923105Bd192cF95A841` i dalje se vide sezona, poredak, turniri, provjera sudionika i mogućnost traženja nagrade, ali ne i administratorski obrasci ili potvrda preuzimanja.
