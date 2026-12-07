# Turnirski bodovi

Autor: Marin Žunić

JMBAG: 0268033979

Oblik: Online

Aplikacija za klub društvenih igara koja organizatorima omogućuje unos rezultata turnira i dodjelu bodova pobjednicima, a igračima zamjenu bodova za nagrade.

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
