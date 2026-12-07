import { expect } from "chai";
import { network } from "hardhat";
import { TurnirskiBodovi__factory, TurnirskiBodoviModul__factory } from "../types/ethers-contracts/index.js";

const { ethers, networkHelpers } = await network.create();

describe("TurnirskiBodovi token", function () {
  async function ugovori() {
    const [vlasnik, administrator, igrac, drugiIgrac, posjetitelj] = await ethers.getSigners();
    const token = await new TurnirskiBodovi__factory(vlasnik).deploy();
    await token.waitForDeployment();
    const modul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await modul.waitForDeployment();
    await token.postaviAdministratora(administrator.address, true);
    await token.postaviModul(await modul.getAddress());
    return { token, modul, vlasnik, administrator, igrac, drugiIgrac, posjetitelj };
  }

  type Ugovori = Awaited<ReturnType<typeof ugovori>>;

  async function otvoriSpremanTurnir(modul: Ugovori["modul"], administrator: Ugovori["administrator"], igrac: Ugovori["igrac"]) {
    await modul.connect(administrator).otvoriTurnir("Turnir");
    const id = await modul.brojTurnira();
    await modul.connect(administrator).prijaviSudionika(id, igrac.address);
    await modul.connect(administrator).unesiRezultat(id, igrac.address, 3);
    return id;
  }

  async function punaGranica() {
    const stanje = await ugovori();
    for (let i = 0; i < 100; i++) {
      const id = await otvoriSpremanTurnir(stanje.modul, stanje.administrator, stanje.igrac);
      await stanje.modul.connect(stanje.administrator).potvrdiPobjednika(id);
    }
    return stanje;
  }

  it("K1: novi token ima naziv Bod, oznaku BOD, nula decimala, granicu 1000 i nula izdanih BOD", async function () {
    const { token } = await networkHelpers.loadFixture(ugovori);
    expect(await token.name()).to.equal("Bod");
    expect(await token.symbol()).to.equal("BOD");
    expect(await token.decimals()).to.equal(0n);
    expect(await token.granica()).to.equal(1000n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K2: samo vlasnik dodaje i uklanja administratora", async function () {
    const { token, vlasnik, posjetitelj } = await networkHelpers.loadFixture(ugovori);
    expect(await token.owner()).to.equal(vlasnik.address);
    expect(await token.jeAdministrator(posjetitelj.address)).to.equal(false);
    await token.postaviAdministratora(posjetitelj.address, true);
    expect(await token.jeAdministrator(posjetitelj.address)).to.equal(true);
    await token.postaviAdministratora(posjetitelj.address, false);
    expect(await token.jeAdministrator(posjetitelj.address)).to.equal(false);
  });

  it("K3: nevlasnik ne moze promijeniti ovlasti", async function () {
    const { token, administrator, posjetitelj } = await networkHelpers.loadFixture(ugovori);
    await expect(token.connect(administrator).postaviAdministratora(posjetitelj.address, true))
      .to.be.revertedWith("Nisi vlasnik");
    expect(await token.jeAdministrator(posjetitelj.address)).to.equal(false);
  });

  it("K4: administrator povecava granicu bez izdavanja BOD", async function () {
    const { token, administrator } = await networkHelpers.loadFixture(ugovori);
    await token.connect(administrator).povecajGranicu(1200);
    expect(await token.granica()).to.equal(1200n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K5: nevlasteni racun ne moze povecati granicu", async function () {
    const { token, posjetitelj } = await networkHelpers.loadFixture(ugovori);
    await expect(token.connect(posjetitelj).povecajGranicu(1200))
      .to.be.revertedWith("Nisi administrator");
    expect(await token.granica()).to.equal(1000n);
  });

  it("K6: granica mora biti strogo veca od prethodne", async function () {
    const { token, administrator } = await networkHelpers.loadFixture(ugovori);
    await expect(token.connect(administrator).povecajGranicu(1000))
      .to.be.revertedWith("Granica mora biti veca");
    await expect(token.connect(administrator).povecajGranicu(999))
      .to.be.revertedWith("Granica mora biti veca");
    expect(await token.granica()).to.equal(1000n);
  });

  it("K7: povezan je tocno objavljeni modul koji izdaje i spaljuje BOD", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(ugovori);
    expect(await token.modul()).to.equal(await modul.getAddress());
    const id = await otvoriSpremanTurnir(modul, administrator, igrac);
    await modul.connect(administrator).potvrdiPobjednika(id);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    await expect(token.potrosiZaNagradu(igrac.address, 1)).to.be.revertedWith("Nisi modul");
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
  });

  it("K8: racun koji nije modul ne moze izdati bodove", async function () {
    const { token, igrac } = await networkHelpers.loadFixture(ugovori);
    await expect(token.dodijeliPobjedniku(igrac.address)).to.be.revertedWith("Nisi modul");
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K14: pri 995 BOD potvrda ne smije preci granicu od 1000", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(punaGranica);
    await modul.connect(administrator).dodajNagradu("Nagrada", 5, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.totalSupply()).to.equal(995n);
    const id = await otvoriSpremanTurnir(modul, administrator, igrac);
    await expect(modul.connect(administrator).potvrdiPobjednika(id))
      .to.be.revertedWith("Granica bodova je dosegnuta");
    expect((await modul.dohvatiTurnir(id)).potvrdjen).to.equal(false);
    expect(await token.balanceOf(igrac.address)).to.equal(995n);
    expect(await token.totalSupply()).to.equal(995n);
  });

  it("K15: transfer odbija prijenos BOD i salda ostaju ista", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(ugovori);
    const id = await otvoriSpremanTurnir(modul, administrator, igrac);
    await modul.connect(administrator).potvrdiPobjednika(id);
    await expect(token.connect(igrac).transfer(drugiIgrac.address, 10))
      .to.be.revertedWith("Prijenos bodova nije dozvoljen");
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(0n);
  });

  it("K16: approve ne omogucuje transferFrom i neuspjeh ne mijenja allowance", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(ugovori);
    const id = await otvoriSpremanTurnir(modul, administrator, igrac);
    await modul.connect(administrator).potvrdiPobjednika(id);
    expect(await token.allowance(igrac.address, drugiIgrac.address)).to.equal(0n);
    await token.connect(igrac).approve(drugiIgrac.address, 10);
    expect(await token.allowance(igrac.address, drugiIgrac.address)).to.equal(10n);
    await expect(token.connect(drugiIgrac).transferFrom(igrac.address, drugiIgrac.address, 10))
      .to.be.revertedWith("Prijenos bodova nije dozvoljen");
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(0n);
    expect(await token.allowance(igrac.address, drugiIgrac.address)).to.equal(10n);
  });

  it("K30: nakon prvog povezivanja ne moze se povezati drugi modul", async function () {
    const { token, modul, vlasnik } = await networkHelpers.loadFixture(ugovori);
    const drugiModul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await drugiModul.waitForDeployment();
    await expect(token.postaviModul(await drugiModul.getAddress()))
      .to.be.revertedWith("Modul je vec postavljen");
    expect(await token.modul()).to.equal(await modul.getAddress());
  });

  it("K33: obican novcanik bez koda ne moze biti povezan kao modul", async function () {
    const [vlasnik, , igrac] = await ethers.getSigners();
    const token = await new TurnirskiBodovi__factory(vlasnik).deploy();
    await token.waitForDeployment();
    await expect(token.postaviModul(igrac.address)).to.be.revertedWith("Modul mora biti ugovor");
    expect(await token.modul()).to.equal(ethers.ZeroAddress);
  });

  it("K40: spaljivanje 10 BOD nakon odbijene potvrde oslobadja mjesto za izdavanje", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(punaGranica);
    const id = await otvoriSpremanTurnir(modul, administrator, igrac);
    expect(await token.totalSupply()).to.equal(1000n);
    await expect(modul.connect(administrator).potvrdiPobjednika(id))
      .to.be.revertedWith("Granica bodova je dosegnuta");
    expect((await modul.dohvatiTurnir(id)).potvrdjen).to.equal(false);
    expect(await token.balanceOf(igrac.address)).to.equal(1000n);
    await modul.connect(administrator).dodajNagradu("Nagrada", 10, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.totalSupply()).to.equal(990n);
    await modul.connect(administrator).potvrdiPobjednika(id);
    expect((await modul.dohvatiTurnir(id)).potvrdjen).to.equal(true);
    expect(await token.balanceOf(igrac.address)).to.equal(1000n);
    expect(await token.totalSupply()).to.equal(1000n);
  });
});
