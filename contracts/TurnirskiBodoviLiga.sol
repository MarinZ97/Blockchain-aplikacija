// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITurnirskiBodoviLiga} from "./ITurnirskiBodoviLiga.sol";
import {ITurnirskiBodoviModul, ITurnirskiBodoviToken} from "./ITurnirskiBodovi.sol";

contract TurnirskiBodoviLiga is ITurnirskiBodoviLiga {
    struct Sezona {
        string naziv;
        bool zakljucena;
        uint256[] turniri;
        uint256 evidentiranih;
        address[] igraci;
        mapping(address => uint256) pobjede;
    }

    ITurnirskiBodoviToken private immutable token;
    ITurnirskiBodoviModul private immutable modul;

    uint256 private _brojSezona;
    mapping(uint256 => Sezona) private sezone;
    mapping(uint256 => uint256) private pripadnostTurnira;
    mapping(uint256 => uint256) private indeksTurnira;
    mapping(uint256 => bool) private evidentiranePobjede;

    // L1: liga koristi samo već povezani token i modul.
    constructor(address adresaTokena, address adresaModula) {
        require(adresaTokena.code.length > 0 && adresaModula.code.length > 0, "Neispravna adresa ugovora");
        token = ITurnirskiBodoviToken(adresaTokena);
        modul = ITurnirskiBodoviModul(adresaModula);
        require(token.modul() == adresaModula, "Token nije povezan s modulom");
    }

    // L2, L9: broj otvorenih sezona.
    function brojSezona() external view override returns (uint256) {
        return _brojSezona;
    }

    // L2, L7, L9: javni podaci o sezoni i napretku evidentiranja.
    function dohvatiSezonu(uint256 sezonaId)
        external
        view
        override
        returns (string memory naziv, bool zakljucena, uint256 brojTurnira, uint256 evidentiranih, uint256 brojIgraca)
    {
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        Sezona storage sezona = sezone[sezonaId];
        return (sezona.naziv, sezona.zakljucena, sezona.turniri.length, sezona.evidentiranih, sezona.igraci.length);
    }

    // L3, L9: ID turnira u sezoni; indeks počinje od 0.
    function turnirSezone(uint256 sezonaId, uint256 indeks) external view override returns (uint256) {
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        require(indeks < sezone[sezonaId].turniri.length, "Turnir nije u sezoni");
        return sezone[sezonaId].turniri[indeks];
    }

    // L6, L9: adresa igrača koji ima barem jednu pobjedu; indeks počinje od 0.
    function igracSezone(uint256 sezonaId, uint256 indeks) external view override returns (address) {
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        require(indeks < sezone[sezonaId].igraci.length, "Igrac nije u sezoni");
        return sezone[sezonaId].igraci[indeks];
    }

    // L4, L6, L9, L11: pobjede su neovisne o stanju BOD tokena.
    function pobjedeIgraca(uint256 sezonaId, address igrac) external view override returns (uint256) {
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        return sezone[sezonaId].pobjede[igrac];
    }

    // L3, L9, L10: za nepridruženi turnir vraća 0.
    function sezonaTurnira(uint256 turnirId) external view override returns (uint256) {
        return pripadnostTurnira[turnirId];
    }

    // L4, L5, L9: za neevidentirani turnir vraća false.
    function pobjedaEvidentirana(uint256 turnirId) external view override returns (bool) {
        return evidentiranePobjede[turnirId];
    }

    // L2, L12: samo administrator otvara sezonu.
    function otvoriSezonu(string calldata naziv) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(bytes(naziv).length > 0, "Naziv sezone je obavezan");
        uint256 sezonaId = ++_brojSezona;
        sezone[sezonaId].naziv = naziv;
        emit SezonaOtvorena(sezonaId, naziv);
    }

    // L3, L8, L10, L13: administrator pridružuje turnir prije unosa rezultata.
    function dodajTurnir(uint256 sezonaId, uint256 turnirId) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        Sezona storage sezona = sezone[sezonaId];
        require(!sezona.zakljucena, "Sezona je zakljucena");
        require(turnirId != 0 && turnirId <= modul.brojTurnira(), "Turnir ne postoji");
        require(pripadnostTurnira[turnirId] == 0, "Turnir je vec u sezoni");
        (, address pobjednik,,) = modul.dohvatiTurnir(turnirId);
        require(pobjednik == address(0), "Turnir vec ima rezultat");

        pripadnostTurnira[turnirId] = sezonaId;
        indeksTurnira[turnirId] = sezona.turniri.length + 1;
        sezona.turniri.push(turnirId);
        emit TurnirDodan(sezonaId, turnirId);
    }

    // L14, L15: administrator uklanja turnir samo prije potvrde pobjednika.
    function ukloniTurnir(uint256 sezonaId, uint256 turnirId) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        Sezona storage sezona = sezone[sezonaId];
        require(!sezona.zakljucena, "Sezona je zakljucena");
        require(pripadnostTurnira[turnirId] == sezonaId, "Turnir nije u sezoni");
        (,,, bool potvrdjen) = modul.dohvatiTurnir(turnirId);
        require(!potvrdjen, "Pobjednik je vec potvrdjen");

        uint256 indeks = indeksTurnira[turnirId] - 1;
        uint256 zadnjiTurnir = sezona.turniri[sezona.turniri.length - 1];
        sezona.turniri[indeks] = zadnjiTurnir;
        indeksTurnira[zadnjiTurnir] = indeks + 1;
        sezona.turniri.pop();
        delete indeksTurnira[turnirId];
        delete pripadnostTurnira[turnirId];
        emit TurnirUklonjen(sezonaId, turnirId);
    }

    // L4, L5, L6, L8, L12: bilo tko upisuje javno potvrđenu pobjedu samo jednom.
    function evidentirajPobjedu(uint256 turnirId) external override {
        uint256 sezonaId = pripadnostTurnira[turnirId];
        require(sezonaId != 0, "Turnir nije u sezoni");
        Sezona storage sezona = sezone[sezonaId];
        require(!sezona.zakljucena, "Sezona je zakljucena");
        require(!evidentiranePobjede[turnirId], "Pobjeda je vec evidentirana");
        (, address pobjednik,, bool potvrdjen) = modul.dohvatiTurnir(turnirId);
        require(potvrdjen && pobjednik != address(0), "Pobjednik nije potvrdjen");

        evidentiranePobjede[turnirId] = true;
        sezona.evidentiranih++;
        if (sezona.pobjede[pobjednik] == 0) sezona.igraci.push(pobjednik);
        sezona.pobjede[pobjednik]++;
        emit PobjedaEvidentirana(sezonaId, turnirId, pobjednik);
    }

    // L7, L8, L12, L13: zaključivanje je moguće tek nakon svih pobjeda.
    function zakljuciSezonu(uint256 sezonaId) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(sezonaId != 0 && sezonaId <= _brojSezona, "Sezona ne postoji");
        Sezona storage sezona = sezone[sezonaId];
        require(!sezona.zakljucena, "Sezona je zakljucena");
        require(sezona.turniri.length > 0, "Sezona nema turnira");
        require(sezona.evidentiranih == sezona.turniri.length, "Nisu evidentirani svi turniri");
        sezona.zakljucena = true;
        emit SezonaZakljucena(sezonaId);
    }
}
