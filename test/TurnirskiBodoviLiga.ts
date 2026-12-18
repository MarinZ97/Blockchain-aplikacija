import { expect } from "chai";
import { network } from "hardhat";
import {
  TurnirskiBodovi__factory,
  TurnirskiBodoviLiga__factory,
  TurnirskiBodoviModul__factory,
} from "../types/ethers-contracts/index.js";

const { ethers, networkHelpers } = await network.create();

describe("TurnirskiBodoviLiga", function () {
  async function povezaniUgovori() {
    const [vlasnik, administrator, igrac, drugiIgrac, posjetitelj] = await ethers.getSigners();
    const token = await new TurnirskiBodovi__factory(vlasnik).deploy();
    await token.waitForDeployment();
    const modul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await modul.waitForDeployment();
    await token.postaviAdministratora(administrator.address, true);
    await token.postaviModul(await modul.getAddress());
    const liga = await new TurnirskiBodoviLiga__factory(vlasnik).deploy(await token.getAddress(), await modul.getAddress());
    await liga.waitForDeployment();
    return { token, modul, liga, vlasnik, administrator, igrac, drugiIgrac, posjetitelj };
  }

  type Ugovori = Awaited<ReturnType<typeof povezaniUgovori>>;

  async function otvoriTurnir(ugovori: Ugovori, pobjednik: Ugovori["igrac"]) {
    await ugovori.modul.connect(ugovori.administrator).otvoriTurnir("Turnir");
    const id = await ugovori.modul.brojTurnira();
    await ugovori.modul.connect(ugovori.administrator).prijaviSudionika(id, pobjednik.address);
    return id;
  }

  async function potvrdiTurnir(ugovori: Ugovori, id: bigint, pobjednik: Ugovori["igrac"]) {
    await ugovori.modul.connect(ugovori.administrator).unesiRezultat(id, pobjednik.address, 3);
    await ugovori.modul.connect(ugovori.administrator).potvrdiPobjednika(id);
  }

  it("L1: liga prihvaca povezani par ugovora i odbija neispravne adrese", async function () {
    const { token, modul, liga, vlasnik, posjetitelj } = await networkHelpers.loadFixture(povezaniUgovori);
    expect(await liga.brojSezona()).to.equal(0n);
    const tvornica = new TurnirskiBodoviLiga__factory(vlasnik);
    await expect(tvornica.deploy(posjetitelj.address, await modul.getAddress()))
      .to.be.revertedWith("Neispravna adresa ugovora");
    await expect(tvornica.deploy(await token.getAddress(), posjetitelj.address))
      .to.be.revertedWith("Neispravna adresa ugovora");
    const drugiModul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await drugiModul.waitForDeployment();
    await expect(tvornica.deploy(await token.getAddress(), await drugiModul.getAddress()))
      .to.be.revertedWith("Token nije povezan s modulom");
  });

  it("L2: administrator otvara sezonu, a neadministrator i prazan naziv se odbijaju", async function () {
    const { liga, administrator, posjetitelj } = await networkHelpers.loadFixture(povezaniUgovori);
    await expect(liga.connect(posjetitelj).otvoriSezonu("Zima")).to.be.revertedWith("Nisi administrator");
    await expect(liga.connect(administrator).otvoriSezonu("")).to.be.revertedWith("Naziv sezone je obavezan");
    expect(await liga.brojSezona()).to.equal(0n);
    await expect(liga.connect(administrator).otvoriSezonu("Zima"))
      .to.emit(liga, "SezonaOtvorena").withArgs(1n, "Zima");
    expect(await liga.brojSezona()).to.equal(1n);
    expect(await liga.dohvatiSezonu(1)).to.deep.equal(["Zima", false, 0n, 0n, 0n]);
  });

  it("L3: administrator dodaje turnir prije rezultata, a neispravni pozivi padaju", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, modul, administrator, igrac, posjetitelj } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const prvi = await otvoriTurnir(ugovori, igrac);
    await expect(liga.connect(posjetitelj).dodajTurnir(1, prvi)).to.be.revertedWith("Nisi administrator");
    await expect(liga.connect(administrator).dodajTurnir(0, prvi)).to.be.revertedWith("Sezona ne postoji");
    await expect(liga.connect(administrator).dodajTurnir(1, 999)).to.be.revertedWith("Turnir ne postoji");
    await expect(liga.connect(administrator).dodajTurnir(1, prvi))
      .to.emit(liga, "TurnirDodan").withArgs(1n, prvi);
    await expect(liga.connect(administrator).dodajTurnir(1, prvi)).to.be.revertedWith("Turnir je vec u sezoni");
    const drugi = await otvoriTurnir(ugovori, igrac);
    await modul.connect(administrator).unesiRezultat(drugi, igrac.address, 2);
    await expect(liga.connect(administrator).dodajTurnir(1, drugi)).to.be.revertedWith("Turnir vec ima rezultat");
    expect(await liga.turnirSezone(1, 0)).to.equal(prvi);
    expect(await liga.sezonaTurnira(drugi)).to.equal(0n);
  });

  it("L4: potvrdena pobjeda donosi jednu ligasku pobjedu, a nepotvrdena nijednu", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac, posjetitelj } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await expect(liga.connect(posjetitelj).evidentirajPobjedu(id)).to.be.revertedWith("Pobjednik nije potvrdjen");
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(0n);
    await potvrdiTurnir(ugovori, id, igrac);
    await expect(liga.connect(posjetitelj).evidentirajPobjedu(id))
      .to.emit(liga, "PobjedaEvidentirana").withArgs(1n, id, igrac.address);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
    expect(await liga.pobjedaEvidentirana(id)).to.equal(true);
  });

  it("L5: isti turnir ne moze dvaput povecati poredak", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac, posjetitelj } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.connect(posjetitelj).evidentirajPobjedu(id);
    await expect(liga.connect(administrator).evidentirajPobjedu(id)).to.be.revertedWith("Pobjeda je vec evidentirana");
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
  });

  it("L6: dvije pobjede istog igraca i jedna drugog daju poredak 2 prema 1", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, modul, administrator, igrac, drugiIgrac, posjetitelj } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    for (const pobjednik of [igrac, igrac, drugiIgrac]) {
      const id = await otvoriTurnir(ugovori, pobjednik);
      if (id === 1n) await modul.connect(administrator).prijaviSudionika(id, posjetitelj.address);
      await liga.connect(administrator).dodajTurnir(1, id);
      await potvrdiTurnir(ugovori, id, pobjednik);
      await liga.evidentirajPobjedu(id);
    }
    expect(await liga.dohvatiSezonu(1)).to.deep.equal(["Zima", false, 3n, 3n, 2n]);
    expect(await liga.igracSezone(1, 0)).to.equal(igrac.address);
    expect(await liga.igracSezone(1, 1)).to.equal(drugiIgrac.address);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(2n);
    expect(await liga.pobjedeIgraca(1, drugiIgrac.address)).to.equal(1n);
    expect(await modul.jeSudionik(1, posjetitelj.address)).to.equal(true);
    expect(await liga.pobjedeIgraca(1, posjetitelj.address)).to.equal(0n);
    await expect(liga.igracSezone(1, 2)).to.be.revertedWith("Igrac nije u sezoni");
  });

  it("L7: sezona se zakljucuje tek kad su evidentirani svi njezini turniri", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.be.revertedWith("Sezona nema turnira");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await liga.connect(administrator).ukloniTurnir(1, id);
    expect(await liga.sezonaTurnira(id)).to.equal(0n);
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.be.revertedWith("Sezona nema turnira");
    expect((await liga.dohvatiSezonu(1)).zakljucena).to.equal(false);
    await liga.connect(administrator).dodajTurnir(1, id);
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.be.revertedWith("Nisu evidentirani svi turniri");
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.evidentirajPobjedu(id);
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.emit(liga, "SezonaZakljucena").withArgs(1n);
    expect((await liga.dohvatiSezonu(1)).zakljucena).to.equal(true);
  });

  it("L8: zakljucena sezona ne prima nove turnire ni promjene poretka", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.evidentirajPobjedu(id);
    await liga.connect(administrator).zakljuciSezonu(1);
    const drugi = await otvoriTurnir(ugovori, igrac);
    await expect(liga.connect(administrator).dodajTurnir(1, drugi)).to.be.revertedWith("Sezona je zakljucena");
    await expect(liga.evidentirajPobjedu(id)).to.be.revertedWith("Sezona je zakljucena");
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.be.revertedWith("Sezona je zakljucena");
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
  });

  it("L9: javna citanja vracaju stanje, a pogresni ID-evi i indeksi padaju", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac, posjetitelj } = ugovori;
    await expect(liga.dohvatiSezonu(0)).to.be.revertedWith("Sezona ne postoji");
    await expect(liga.pobjedeIgraca(1, igrac.address)).to.be.revertedWith("Sezona ne postoji");
    expect(await liga.sezonaTurnira(999)).to.equal(0n);
    expect(await liga.pobjedaEvidentirana(999)).to.equal(false);
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    expect(await liga.connect(posjetitelj).turnirSezone(1, 0)).to.equal(id);
    expect(await liga.sezonaTurnira(id)).to.equal(1n);
    await expect(liga.turnirSezone(1, 1)).to.be.revertedWith("Turnir nije u sezoni");
    await expect(liga.igracSezone(1, 0)).to.be.revertedWith("Igrac nije u sezoni");
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.evidentirajPobjedu(id);
    expect(await liga.connect(posjetitelj).igracSezone(1, 0)).to.equal(igrac.address);
    await expect(liga.igracSezone(2, 0)).to.be.revertedWith("Sezona ne postoji");
  });

  it("L10: jedan turnir ne moze pripadati dvjema sezonama", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    await liga.connect(administrator).otvoriSezonu("Proljece");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await expect(liga.connect(administrator).dodajTurnir(2, id)).to.be.revertedWith("Turnir je vec u sezoni");
    expect(await liga.sezonaTurnira(id)).to.equal(1n);
    expect((await liga.dohvatiSezonu(2)).brojTurnira).to.equal(0n);
  });

  it("L11: trosenje BOD za nagradu ne mijenja ligaske pobjede", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { token, modul, liga, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.evidentirajPobjedu(id);
    await modul.connect(administrator).dodajNagradu("Igra", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
  });

  it("L12: igrac moze evidentirati, ali ne moze otvoriti ni zakljuciti sezonu", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac } = ugovori;
    await expect(liga.connect(igrac).otvoriSezonu("Zima")).to.be.revertedWith("Nisi administrator");
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await potvrdiTurnir(ugovori, id, igrac);
    await liga.connect(igrac).evidentirajPobjedu(id);
    await expect(liga.connect(igrac).zakljuciSezonu(1)).to.be.revertedWith("Nisi administrator");
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
  });

  it("L13: uklonjeni administrator vise ne moze upravljati ligom", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { token, liga, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const id = await otvoriTurnir(ugovori, igrac);
    await token.postaviAdministratora(administrator.address, false);
    await expect(liga.connect(administrator).dodajTurnir(1, id)).to.be.revertedWith("Nisi administrator");
    await expect(liga.connect(administrator).zakljuciSezonu(1)).to.be.revertedWith("Nisi administrator");
    expect(await liga.dohvatiSezonu(1)).to.deep.equal(["Zima", false, 0n, 0n, 0n]);
  });

  it("L14: administrator uklanja nepotvrdeni turnir i zakljucuje sezonu", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, modul, administrator, igrac } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    const otkazan = await otvoriTurnir(ugovori, igrac);
    const odigran = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, otkazan);
    await liga.connect(administrator).dodajTurnir(1, odigran);
    await modul.connect(administrator).unesiRezultat(otkazan, igrac.address, 2);
    await potvrdiTurnir(ugovori, odigran, igrac);
    await liga.evidentirajPobjedu(odigran);
    await expect(liga.connect(administrator).zakljuciSezonu(1))
      .to.be.revertedWith("Nisu evidentirani svi turniri");

    await expect(liga.connect(administrator).ukloniTurnir(1, otkazan))
      .to.emit(liga, "TurnirUklonjen").withArgs(1n, otkazan);
    expect(await liga.sezonaTurnira(otkazan)).to.equal(0n);
    expect(await liga.turnirSezone(1, 0)).to.equal(odigran);
    expect(await liga.dohvatiSezonu(1)).to.deep.equal(["Zima", false, 1n, 1n, 1n]);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
    await liga.connect(administrator).zakljuciSezonu(1);
    expect((await liga.dohvatiSezonu(1)).zakljucena).to.equal(true);
  });

  it("L15: neovlasteno uklanjanje i potvrdeni pobjednik cuvaju stanje", async function () {
    const ugovori = await networkHelpers.loadFixture(povezaniUgovori);
    const { liga, administrator, igrac, posjetitelj } = ugovori;
    await liga.connect(administrator).otvoriSezonu("Zima");
    await liga.connect(administrator).otvoriSezonu("Proljece");
    const id = await otvoriTurnir(ugovori, igrac);
    await liga.connect(administrator).dodajTurnir(1, id);
    await expect(liga.connect(posjetitelj).ukloniTurnir(1, id))
      .to.be.revertedWith("Nisi administrator");
    await expect(liga.connect(administrator).ukloniTurnir(2, id))
      .to.be.revertedWith("Turnir nije u sezoni");
    await potvrdiTurnir(ugovori, id, igrac);
    await expect(liga.connect(administrator).ukloniTurnir(1, id))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await liga.sezonaTurnira(id)).to.equal(1n);
    expect(await liga.turnirSezone(1, 0)).to.equal(id);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(0n);
    await liga.evidentirajPobjedu(id);
    expect(await liga.pobjedeIgraca(1, igrac.address)).to.equal(1n);
  });
});
