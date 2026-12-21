// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITurnirskiBodoviModul, ITurnirskiBodoviToken} from "./ITurnirskiBodovi.sol";

contract TurnirskiBodoviModul is ITurnirskiBodoviModul {
    struct Turnir {
        string naziv;
        address pobjednik;
        uint256 rezultat;
        bool potvrdjen;
    }

    struct Nagrada {
        string naziv;
        uint256 cijena;
        uint256 pocetnaZaliha;
        uint256 preostalaZaliha;
    }

    struct Zahtjev {
        address igrac;
        uint256 nagradaId;
        bool preuzeto;
    }

    ITurnirskiBodoviToken private immutable token;

    uint256 private _brojTurnira;
    uint256 private _brojNagrada;
    uint256 private _brojZahtjeva;

    mapping(uint256 => Turnir) private turniri;
    mapping(uint256 => mapping(address => bool)) private sudionici;
    mapping(uint256 => Nagrada) private nagrade;
    mapping(uint256 => Zahtjev) private zahtjevi;

    // Adresa tokena zadaje se pri objavi modula.
    constructor(address adresaTokena) {
        token = ITurnirskiBodoviToken(adresaTokena);
    }

    // K9, K26, K29, K34, K35: javni podaci o turniru.
    function dohvatiTurnir(uint256 turnirId)
        external
        view
        override
        returns (string memory naziv, address pobjednik, uint256 rezultat, bool potvrdjen)
    {
        Turnir storage turnir = turniri[turnirId];
        return (turnir.naziv, turnir.pobjednik, turnir.rezultat, turnir.potvrdjen);
    }

    // K9, K10, K11, K12, K26: javna provjera prijave sudionika.
    function jeSudionik(uint256 turnirId, address adresa) external view override returns (bool) {
        return sudionici[turnirId][adresa];
    }

    // K17, K19, K20, K21, K22, K41: javni podaci o nagradi.
    function dohvatiNagradu(uint256 nagradaId)
        external
        view
        override
        returns (string memory naziv, uint256 cijena, uint256 pocetnaZaliha, uint256 preostalaZaliha)
    {
        Nagrada storage nagrada = nagrade[nagradaId];
        return (nagrada.naziv, nagrada.cijena, nagrada.pocetnaZaliha, nagrada.preostalaZaliha);
    }

    // K19, K20, K23, K24, K25: javni podaci o zahtjevu.
    function dohvatiZahtjev(uint256 zahtjevId)
        external
        view
        override
        returns (address igrac, uint256 nagradaId, bool preuzeto)
    {
        Zahtjev storage zahtjev = zahtjevi[zahtjevId];
        return (zahtjev.igrac, zahtjev.nagradaId, zahtjev.preuzeto);
    }

    // K9, K38: broj otvorenih turnira.
    function brojTurnira() external view override returns (uint256) {
        return _brojTurnira;
    }

    // K17, K18, K32: broj objavljenih nagrada.
    function brojNagrada() external view override returns (uint256) {
        return _brojNagrada;
    }

    // K19, K20, K21, K22, K41: broj uspjesnih zahtjeva.
    function brojZahtjeva() external view override returns (uint256) {
        return _brojZahtjeva;
    }

    // K9: samo administrator otvara turnir.
    function otvoriTurnir(string calldata naziv) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        uint256 turnirId = ++_brojTurnira;
        turniri[turnirId].naziv = naziv;
    }

    // K9, K10, K28, K37, K38: samo administrator prijavljuje sudionika prije unosa rezultata.
    function prijaviSudionika(uint256 turnirId, address adresa) external override {
        require(turnirId != 0 && turnirId <= _brojTurnira, "Turnir ne postoji");
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(adresa != address(0), "Neispravna adresa");

        Turnir storage turnir = turniri[turnirId];
        require(!turnir.potvrdjen, "Pobjednik je vec potvrdjen");
        require(turnir.pobjednik == address(0), "Rezultat je vec unesen");
        require(!sudionici[turnirId][adresa], "Sudionik je vec prijavljen");

        sudionici[turnirId][adresa] = true;
    }

    // K11, K26, K27, K29, K34, K35, K38: administrator upisuje ili ispravlja rezultat.
    function unesiRezultat(uint256 turnirId, address pobjednik, uint256 rezultat) external override {
        require(turnirId != 0 && turnirId <= _brojTurnira, "Turnir ne postoji");
        require(token.jeAdministrator(msg.sender), "Nisi administrator");

        Turnir storage turnir = turniri[turnirId];
        require(!turnir.potvrdjen, "Pobjednik je vec potvrdjen");
        require(sudionici[turnirId][pobjednik], "Pobjednik nije sudionik");

        turnir.pobjednik = pobjednik;
        turnir.rezultat = rezultat;
        emit RezultatUnesen(turnirId, pobjednik, rezultat);
    }

    // K12, K13, K14, K34, K36, K39, K40: potvrda i dodjela 10 BOD jedna su transakcija.
    function potvrdiPobjednika(uint256 turnirId) external override {
        require(turnirId != 0 && turnirId <= _brojTurnira, "Turnir ne postoji");
        require(token.jeAdministrator(msg.sender), "Nisi administrator");

        Turnir storage turnir = turniri[turnirId];
        require(!turnir.potvrdjen, "Pobjednik je vec potvrdjen");
        require(turnir.pobjednik != address(0), "Rezultat nije unesen");

        // Ako dodjela BOD ne uspije, poništava se i ova potvrda.
        turnir.potvrdjen = true;
        token.dodijeliPobjedniku(turnir.pobjednik);
    }

    // K17, K18, K32: samo administrator objavljuje nagradu.
    function dodajNagradu(string calldata naziv, uint256 cijena, uint256 zaliha) external override {
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(cijena > 0, "Cijena mora biti veca od nule");
        require(zaliha > 0, "Zaliha mora biti veca od nule");

        uint256 nagradaId = ++_brojNagrada;
        nagrade[nagradaId] = Nagrada(naziv, cijena, zaliha, zaliha);
    }

    // K17, K19, K20, K21, K22, K40, K41: igrac trosi svoje BOD za jedan komad nagrade.
    function zatraziNagradu(uint256 nagradaId) external override {
        require(nagradaId != 0 && nagradaId <= _brojNagrada, "Nagrada ne postoji");

        Nagrada storage nagrada = nagrade[nagradaId];
        require(nagrada.preostalaZaliha > 0, "Nagrada nije dostupna");

        // Ako spaljivanje BOD ne uspije, poništavaju se zaliha i zahtjev.
        --nagrada.preostalaZaliha;
        uint256 zahtjevId = ++_brojZahtjeva;
        zahtjevi[zahtjevId] = Zahtjev(msg.sender, nagradaId, false);
        token.potrosiZaNagradu(msg.sender, nagrada.cijena);
    }

    // K17, K23, K24, K25: samo administrator jednom biljezi preuzimanje zahtjeva.
    function potvrdiPreuzimanje(uint256 zahtjevId) external override {
        require(zahtjevId != 0 && zahtjevId <= _brojZahtjeva, "Zahtjev ne postoji");
        require(token.jeAdministrator(msg.sender), "Nisi administrator");
        require(!zahtjevi[zahtjevId].preuzeto, "Nagrada je vec preuzeta");

        zahtjevi[zahtjevId].preuzeto = true;
        emit PreuzimanjePotvrdjeno(zahtjevId);
    }
}
