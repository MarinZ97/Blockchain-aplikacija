// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITurnirskiBodoviLiga {
    event SezonaOtvorena(uint256 indexed sezonaId, string naziv);
    event TurnirDodan(uint256 indexed sezonaId, uint256 indexed turnirId);
    event TurnirUklonjen(uint256 indexed sezonaId, uint256 indexed turnirId);
    event PobjedaEvidentirana(uint256 indexed sezonaId, uint256 indexed turnirId, address indexed pobjednik);
    event SezonaZakljucena(uint256 indexed sezonaId);

    /// Svatko; SPEC_LIGA: L2, L9.
    function brojSezona() external view returns (uint256);

    /// Svatko; SPEC_LIGA: L2, L7, L9.
    function dohvatiSezonu(uint256 sezonaId)
        external
        view
        returns (string memory naziv, bool zakljucena, uint256 brojTurnira, uint256 evidentiranih, uint256 brojIgraca);

    /// Svatko; SPEC_LIGA: L3, L9.
    function turnirSezone(uint256 sezonaId, uint256 indeks) external view returns (uint256);

    /// Svatko; SPEC_LIGA: L6, L9.
    function igracSezone(uint256 sezonaId, uint256 indeks) external view returns (address);

    /// Svatko; SPEC_LIGA: L4, L6, L9, L11.
    function pobjedeIgraca(uint256 sezonaId, address igrac) external view returns (uint256);

    /// Svatko; SPEC_LIGA: L3, L9, L10.
    function sezonaTurnira(uint256 turnirId) external view returns (uint256);

    /// Svatko; SPEC_LIGA: L4, L5, L9.
    function pobjedaEvidentirana(uint256 turnirId) external view returns (bool);

    /// Administrator; SPEC_LIGA: L2, L12.
    function otvoriSezonu(string calldata naziv) external;

    /// Administrator; SPEC_LIGA: L3, L8, L10, L13.
    function dodajTurnir(uint256 sezonaId, uint256 turnirId) external;

    /// Administrator; SPEC_LIGA: L14, L15.
    function ukloniTurnir(uint256 sezonaId, uint256 turnirId) external;

    /// Svatko; SPEC_LIGA: L4, L5, L6, L8, L12.
    function evidentirajPobjedu(uint256 turnirId) external;

    /// Administrator; SPEC_LIGA: L7, L8, L12, L13.
    function zakljuciSezonu(uint256 sezonaId) external;
}
