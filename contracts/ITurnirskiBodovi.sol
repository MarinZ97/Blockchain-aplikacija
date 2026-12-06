// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";

// IERC20Metadata uključuje standardne ERC-20 događaje Transfer i Approval.
interface ITurnirskiBodoviToken is IERC20Metadata {

    /// Svatko; SPEC: K1.
    function name() external view override returns (string memory);

    /// Svatko; SPEC: K1.
    function symbol() external view override returns (string memory);

    /// Svatko; SPEC: K1.
    function decimals() external view override returns (uint8);

    /// Svatko; SPEC: K1, K4, K12, K14, K19, K21, K40.
    function totalSupply() external view override returns (uint256);

    /// Svatko; SPEC: K8, K12, K15, K16, K19, K21, K34, K40, K41.
    function balanceOf(address racun) external view override returns (uint256);

    /// Svatko; SPEC: K16.
    function allowance(address vlasnik, address trositelj) external view override returns (uint256);

    /// Svaki racun za vlastiti allowance; SPEC: K16.
    function approve(address trositelj, uint256 iznos) external override returns (bool);

    /// Nitko ne smije prenijeti BOD; SPEC: K15.
    function transfer(address primatelj, uint256 iznos) external override returns (bool);

    /// Nitko ne smije prenijeti BOD; SPEC: K16.
    function transferFrom(address posiljatelj, address primatelj, uint256 iznos) external override returns (bool);

    /// Svatko; SPEC: K2, K3.
    function owner() external view returns (address);

    /// Svatko; SPEC: K2, K5, K31.
    function jeAdministrator(address racun) external view returns (bool);

    /// Svatko; SPEC: K1, K4, K5, K6, K14, K40.
    function granica() external view returns (uint256);

    /// Svatko; SPEC: K7, K30, K33, K39.
    function modul() external view returns (address);

    /// Samo vlasnik; SPEC: K2, K3, K31.
    function postaviAdministratora(address adresa, bool aktivan) external;

    /// Samo administrator; SPEC: K4, K5, K6.
    function povecajGranicu(uint256 novaGranica) external;

    /// Samo vlasnik; SPEC: K7, K30, K33.
    function postaviModul(address adresa) external;

    /// Samo povezani modul pri potvrdi pobjednika; SPEC: K8, K12, K14, K34, K39, K40.
    function dodijeliPobjedniku(address adresa) external;

    /// Samo povezani modul pri zahtjevu za nagradu; SPEC: K19, K20, K21, K40, K41.
    function potrosiZaNagradu(address adresa, uint256 cijena) external;
}

interface ITurnirskiBodoviModul {
    event RezultatUnesen(uint256 indexed turnirId, address indexed pobjednik, uint256 rezultat);
    event PreuzimanjePotvrdjeno(uint256 indexed zahtjevId);

    /// Svatko; SPEC: K9, K26, K29, K34, K35.
    function dohvatiTurnir(uint256 turnirId)
        external
        view
        returns (string memory naziv, address pobjednik, uint256 rezultat, bool potvrdjen);

    /// Svatko; SPEC: K9, K10, K11, K12, K26.
    function jeSudionik(uint256 turnirId, address adresa) external view returns (bool);

    /// Svatko; SPEC: K17, K19, K20, K21, K22, K41.
    function dohvatiNagradu(uint256 nagradaId)
        external
        view
        returns (string memory naziv, uint256 cijena, uint256 pocetnaZaliha, uint256 preostalaZaliha);

    /// Svatko; SPEC: K19, K20, K23, K24, K25.
    function dohvatiZahtjev(uint256 zahtjevId)
        external
        view
        returns (address igrac, uint256 nagradaId, bool preuzeto);

    /// Svatko; SPEC: K9, K38.
    function brojTurnira() external view returns (uint256);

    /// Svatko; SPEC: K17, K18, K32.
    function brojNagrada() external view returns (uint256);

    /// Svatko; SPEC: K19, K20, K21, K22, K41.
    function brojZahtjeva() external view returns (uint256);

    /// Samo administrator; SPEC: K9.
    function otvoriTurnir(string calldata naziv) external;

    /// Samo administrator; SPEC: K9, K10, K28, K37, K38.
    function prijaviSudionika(uint256 turnirId, address adresa) external;

    /// Samo administrator; SPEC: K11, K26, K27, K29, K34, K35, K38.
    function unesiRezultat(uint256 turnirId, address pobjednik, uint256 rezultat) external;

    /// Samo administrator; SPEC: K12, K13, K14, K34, K36, K39, K40.
    function potvrdiPobjednika(uint256 turnirId) external;

    /// Samo administrator; SPEC: K17, K18, K32.
    function dodajNagradu(string calldata naziv, uint256 cijena, uint256 zaliha) external;

    /// Igrac za sebe; SPEC: K17, K19, K20, K21, K22, K40, K41.
    function zatraziNagradu(uint256 nagradaId) external;

    /// Samo administrator; SPEC: K17, K23, K24, K25.
    function potvrdiPreuzimanje(uint256 zahtjevId) external;
}
