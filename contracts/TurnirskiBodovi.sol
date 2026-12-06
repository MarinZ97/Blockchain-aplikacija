// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ITurnirskiBodoviToken} from "./ITurnirskiBodovi.sol";

contract TurnirskiBodovi is ERC20, Ownable, ITurnirskiBodoviToken {
    // K2, K5, K31: jedan popis administratora za token i modul.
    mapping(address => bool) public override jeAdministrator;

    // K1, K4, K5, K6, K14, K40: granica trenutačne ukupne količine.
    uint256 public override granica = 1000;

    // K7, K30, K33, K39: povezani modul postavlja se samo jednom.
    address public override modul;

    // K1: vlasnik je račun koji objavljuje token.
    constructor() ERC20("Bod", "BOD") Ownable(msg.sender) {}

    // K1: javni naziv tokena.
    function name() public view override(ERC20, ITurnirskiBodoviToken) returns (string memory) {
        return super.name();
    }

    // K1: javna oznaka tokena.
    function symbol() public view override(ERC20, ITurnirskiBodoviToken) returns (string memory) {
        return super.symbol();
    }

    // K1: jedan BOD je jedan cijeli bod.
    function decimals() public pure override(ERC20, ITurnirskiBodoviToken) returns (uint8) {
        return 0;
    }

    // K1, K4, K12, K14, K19, K21, K40: trenutačna količina u optjecaju.
    function totalSupply() public view override(ERC20, ITurnirskiBodoviToken) returns (uint256) {
        return super.totalSupply();
    }

    // K8, K12, K15, K16, K19, K21, K34, K40, K41: saldo igrača.
    function balanceOf(address racun) public view override(ERC20, ITurnirskiBodoviToken) returns (uint256) {
        return super.balanceOf(racun);
    }

    // K16: odobrenje ostaje nakon odbijenog transferFrom.
    function allowance(address vlasnik, address trositelj)
        public
        view
        override(ERC20, ITurnirskiBodoviToken)
        returns (uint256)
    {
        return super.allowance(vlasnik, trositelj);
    }

    // K16: standardno odobrenje ne omogućuje prijenos BOD.
    function approve(address trositelj, uint256 iznos)
        public
        override(ERC20, ITurnirskiBodoviToken)
        returns (bool)
    {
        return super.approve(trositelj, iznos);
    }

    // K15: članovi ne mogu prenijeti bodove.
    function transfer(address, uint256) public pure override(ERC20, ITurnirskiBodoviToken) returns (bool) {
        revert("Prijenos bodova nije dozvoljen");
    }

    // K16: ni odobrenje ne omogućuje prijenos bodova.
    function transferFrom(address, address, uint256)
        public
        pure
        override(ERC20, ITurnirskiBodoviToken)
        returns (bool)
    {
        revert("Prijenos bodova nije dozvoljen");
    }

    // K2, K3: javni vlasnik iz Ownable ugovora.
    function owner() public view override(Ownable, ITurnirskiBodoviToken) returns (address) {
        return super.owner();
    }

    // K2, K3, K31: samo vlasnik mijenja ovlasti administratora.
    function postaviAdministratora(address adresa, bool aktivan) external override {
        require(msg.sender == owner(), "Nisi vlasnik");
        require(adresa != address(0), "Neispravna adresa");
        jeAdministrator[adresa] = aktivan;
    }

    // K4, K5, K6: administrator smije samo povećati granicu.
    function povecajGranicu(uint256 novaGranica) external override {
        require(jeAdministrator[msg.sender], "Nisi administrator");
        require(novaGranica > granica, "Granica mora biti veca");
        granica = novaGranica;
    }

    // K7, K30, K33: vlasnik povezuje već objavljeni ugovor modula.
    function postaviModul(address adresa) external override {
        require(msg.sender == owner(), "Nisi vlasnik");
        require(adresa != address(0), "Neispravna adresa");
        require(modul == address(0), "Modul je vec postavljen");
        require(adresa.code.length > 0, "Modul mora biti ugovor");
        modul = adresa;
    }

    // K8, K12, K14, K34, K39, K40: samo modul izdaje 10 BOD pobjedniku.
    function dodijeliPobjedniku(address adresa) external override {
        require(modul != address(0), "Modul nije postavljen");
        require(msg.sender == modul, "Nisi modul");
        require(granica - totalSupply() >= 10, "Granica bodova je dosegnuta");
        _mint(adresa, 10);
    }

    // K19, K20, K21, K40, K41: samo modul spaljuje cijenu zahtjeva.
    function potrosiZaNagradu(address adresa, uint256 cijena) external override {
        require(msg.sender == modul, "Nisi modul");
        require(balanceOf(adresa) >= cijena, "Nedovoljno bodova");
        _burn(adresa, cijena);
    }
}
