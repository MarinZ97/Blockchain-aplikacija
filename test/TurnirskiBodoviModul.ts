import { expect } from "chai";
import { network } from "hardhat";
import { TurnirskiBodovi__factory, TurnirskiBodoviModul__factory } from "../types/ethers-contracts/index.js";

const { ethers, networkHelpers } = await network.create();

describe("TurnirskiBodoviModul", function () {
  async function povezaniUgovori() {
    const [vlasnik, administrator, igrac, drugiIgrac, posjetitelj] = await ethers.getSigners();
    const token = await new TurnirskiBodovi__factory(vlasnik).deploy();
    await token.waitForDeployment();
    const modul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await modul.waitForDeployment();
    await token.postaviAdministratora(administrator.address, true);
    await token.postaviModul(await modul.getAddress());
    return { token, modul, vlasnik, administrator, igrac, drugiIgrac, posjetitelj };
  }

  type Ugovori = Awaited<ReturnType<typeof povezaniUgovori>>;

  async function pobjeda(modul: Ugovori["modul"], administrator: Ugovori["administrator"], igrac: Ugovori["igrac"]) {
    await modul.connect(administrator).otvoriTurnir("Turnir");
    const turnirId = await modul.brojTurnira();
    await modul.connect(administrator).prijaviSudionika(turnirId, igrac.address);
    await modul.connect(administrator).unesiRezultat(turnirId, igrac.address, 3);
    await modul.connect(administrator).potvrdiPobjednika(turnirId);
    return turnirId;
  }

  it("K9: administrator otvara turnir, prijavljuje sudionika i javna citanja vracaju podatke", async function () {
    const { modul, administrator, igrac, posjetitelj } = await networkHelpers.loadFixture(povezaniUgovori);
    await expect(modul.connect(posjetitelj).otvoriTurnir("Neovlasten"))
      .to.be.revertedWith("Nisi administrator");
    expect(await modul.brojTurnira()).to.equal(0n);

    await modul.connect(administrator).otvoriTurnir("Sah");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    expect(await modul.brojTurnira()).to.equal(1n);
    expect(await modul.jeSudionik(1, igrac.address)).to.equal(true);
    expect(await modul.jeSudionik(1, posjetitelj.address)).to.equal(false);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Sah", ethers.ZeroAddress, 0n, false]);
    await modul.connect(administrator).otvoriTurnir("Go");
    expect(await modul.brojTurnira()).to.equal(2n);
    expect(await modul.dohvatiTurnir(2)).to.deep.equal(["Go", ethers.ZeroAddress, 0n, false]);
  });

  it("K10: ponovljena prijava se odbija, a zatvaranje prijava i ispravak cuvaju stanje", async function () {
    const { modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).prijaviSudionika(1, drugiIgrac.address);
    await expect(modul.connect(administrator).prijaviSudionika(1, igrac.address))
      .to.be.revertedWith("Sudionik je vec prijavljen");
    await expect(modul.connect(administrator).unesiRezultat(1, igrac.address, 3))
      .to.emit(modul, "RezultatUnesen").withArgs(1n, igrac.address, 3n);
    await expect(modul.connect(administrator).prijaviSudionika(1, ethers.ZeroAddress))
      .to.be.revertedWith("Neispravna adresa");
    await expect(modul.connect(administrator).prijaviSudionika(1, (await ethers.getSigners())[4].address))
      .to.be.revertedWith("Rezultat je vec unesen");
    await modul.connect(administrator).unesiRezultat(1, drugiIgrac.address, 4);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", drugiIgrac.address, 4n, false]);
    await modul.connect(administrator).potvrdiPobjednika(1);
    await expect(modul.connect(administrator).unesiRezultat(1, igrac.address, 5))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    await expect(modul.connect(administrator).prijaviSudionika(1, (await ethers.getSigners())[4].address))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", drugiIgrac.address, 4n, true]);
  });

  it("K11: neprijavljen pobjednik se odbija bez promjene rezultata", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await expect(modul.connect(administrator).unesiRezultat(1, drugiIgrac.address, 3))
      .to.be.revertedWith("Pobjednik nije sudionik");
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", ethers.ZeroAddress, 0n, false]);
    await expect(modul.connect(administrator).potvrdiPobjednika(1))
      .to.be.revertedWith("Rezultat nije unesen");
    expect(await token.totalSupply()).to.equal(0n);

    await modul.connect(administrator).unesiRezultat(1, igrac.address, 0);
    await modul.connect(administrator).potvrdiPobjednika(1);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, 0n, true]);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(10n);
    await expect(modul.connect(administrator).potvrdiPobjednika(1))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await token.totalSupply()).to.equal(10n);
  });

  it("K39: nepovezani modul ne potvrdjuje pobjednika niti izdaje BOD", async function () {
    const [vlasnik, administrator, igrac] = await ethers.getSigners();
    const token = await new TurnirskiBodovi__factory(vlasnik).deploy();
    await token.waitForDeployment();
    const modul = await new TurnirskiBodoviModul__factory(vlasnik).deploy(await token.getAddress());
    await modul.waitForDeployment();
    await token.postaviAdministratora(administrator.address, true);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, 3);
    await expect(modul.connect(administrator).potvrdiPobjednika(1))
      .to.be.revertedWith("Modul nije postavljen");
    expect((await modul.dohvatiTurnir(1)).potvrdjen).to.equal(false);
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K17: nagrada ima fiksnu cijenu i pocetnu zalihu", async function () {
    const { modul, administrator, igrac, posjetitelj } = await networkHelpers.loadFixture(povezaniUgovori);
    await expect(modul.connect(posjetitelj).dodajNagradu("Nagrada", 6, 2))
      .to.be.revertedWith("Nisi administrator");
    await expect(modul.connect(administrator).dodajNagradu("Nagrada", 0, 2))
      .to.be.revertedWith("Cijena mora biti veca od nule");
    await expect(modul.connect(administrator).dodajNagradu("Nagrada", 1, 0))
      .to.be.revertedWith("Zaliha mora biti veca od nule");
    expect(await modul.brojNagrada()).to.equal(0n);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 2);
    expect(await modul.brojNagrada()).to.equal(1n);
    expect(await modul.dohvatiNagradu(1)).to.deep.equal(["Nagrada", 6n, 2n, 2n]);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await modul.dohvatiNagradu(1)).to.deep.equal(["Nagrada", 6n, 2n, 1n]);
    await modul.connect(administrator).potvrdiPreuzimanje(1);
    expect(await modul.dohvatiNagradu(1)).to.deep.equal(["Nagrada", 6n, 2n, 1n]);
  });

  it("K19: zahtjev spaljuje cijenu i smanjuje zalihu za jedan", async function () {
    const { token, modul, administrator, igrac, posjetitelj } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 2);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await token.totalSupply()).to.equal(4n);
    expect(await modul.dohvatiNagradu(1)).to.deep.equal(["Nagrada", 6n, 2n, 1n]);
    expect(await modul.brojZahtjeva()).to.equal(1n);
    expect(await modul.dohvatiZahtjev(1)).to.deep.equal([igrac.address, 1n, false]);

    await expect(modul.connect(posjetitelj).potvrdiPreuzimanje(1))
      .to.be.revertedWith("Nisi administrator");
    await expect(modul.connect(administrator).potvrdiPreuzimanje(1))
      .to.emit(modul, "PreuzimanjePotvrdjeno").withArgs(1n);
    expect(await modul.dohvatiZahtjev(1)).to.deep.equal([igrac.address, 1n, true]);
    expect(await modul.dohvatiNagradu(1)).to.deep.equal(["Nagrada", 6n, 2n, 1n]);
    expect(await token.totalSupply()).to.equal(4n);
    await expect(modul.connect(administrator).potvrdiPreuzimanje(1))
      .to.be.revertedWith("Nagrada je vec preuzeta");
  });

  it("K21: igrac s 4 BOD ne moze kupiti nagradu od 6 BOD", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 2);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    await expect(modul.connect(igrac).zatraziNagradu(1))
      .to.be.revertedWith("Nedovoljno bodova");
    expect(await modul.brojZahtjeva()).to.equal(1n);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(1n);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await token.totalSupply()).to.equal(4n);
  });

  it("K20: isti igrac moze ponovno kupiti s dovoljno BOD i dobiva drugi ID", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 2);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    await expect(modul.connect(igrac).zatraziNagradu(1))
      .to.be.revertedWith("Nedovoljno bodova");
    expect(await modul.brojZahtjeva()).to.equal(1n);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(1n);

    await pobjeda(modul, administrator, igrac);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(igrac.address)).to.equal(8n);
    expect(await token.totalSupply()).to.equal(8n);
    expect(await modul.brojZahtjeva()).to.equal(2n);
    expect(await modul.dohvatiZahtjev(1)).to.deep.equal([igrac.address, 1n, false]);
    expect(await modul.dohvatiZahtjev(2)).to.deep.equal([igrac.address, 1n, false]);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(0n);
  });

  it("K31: uklonjeni administrator vise ne moze otvoriti turnir", async function () {
    const { token, modul, administrator } = await networkHelpers.loadFixture(povezaniUgovori);
    await token.postaviAdministratora(administrator.address, false);
    await expect(modul.connect(administrator).otvoriTurnir("Turnir"))
      .to.be.revertedWith("Nisi administrator");
    expect(await modul.brojTurnira()).to.equal(0n);
  });

  it("K35: najveci uint256 rezultat sprema se bez dodjele BOD prije potvrde", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, ethers.MaxUint256);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, ethers.MaxUint256, false]);
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
  });

  it("K38: nepostojeci ID-evi radnji odbijaju se tocno propisanim porukama", async function () {
    const { modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Postojeci");
    await expect(modul.connect(administrator).prijaviSudionika(2, igrac.address))
      .to.be.revertedWith("Turnir ne postoji");
    await expect(modul.connect(administrator).unesiRezultat(2, igrac.address, 3))
      .to.be.revertedWith("Turnir ne postoji");
    await expect(modul.connect(administrator).potvrdiPobjednika(2))
      .to.be.revertedWith("Turnir ne postoji");
    await expect(modul.connect(igrac).zatraziNagradu(1))
      .to.be.revertedWith("Nagrada ne postoji");
    await expect(modul.connect(administrator).potvrdiPreuzimanje(1))
      .to.be.revertedWith("Zahtjev ne postoji");
    expect(await modul.brojTurnira()).to.equal(1n);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Postojeci", ethers.ZeroAddress, 0n, false]);
    expect(await modul.brojNagrada()).to.equal(0n);
    expect(await modul.brojZahtjeva()).to.equal(0n);
  });

  it("K12: prva potvrda pobjednika izdaje 10 BOD i potvrdu turnira", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, 3);
    expect(await token.totalSupply()).to.equal(0n);
    await modul.connect(administrator).potvrdiPobjednika(1);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(10n);
    expect((await modul.dohvatiTurnir(1)).potvrdjen).to.equal(true);
  });

  it("K13: ponovljena potvrda ne izdaje dodatne bodove", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    const turnirId = await pobjeda(modul, administrator, igrac);
    await expect(modul.connect(administrator).potvrdiPobjednika(turnirId))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(10n);
  });

  it("K18: nagrada s cijenom nula ne nastaje", async function () {
    const { modul, administrator } = await networkHelpers.loadFixture(povezaniUgovori);
    await expect(modul.connect(administrator).dodajNagradu("Nagrada", 0, 1))
      .to.be.revertedWith("Cijena mora biti veca od nule");
    expect(await modul.brojNagrada()).to.equal(0n);
  });

  it("K22: rasprodana nagrada ne spaljuje bodove i ne stvara zahtjev", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await pobjeda(modul, administrator, drugiIgrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(14n);
    await expect(modul.connect(drugiIgrac).zatraziNagradu(1))
      .to.be.revertedWith("Nagrada nije dostupna");
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(14n);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(0n);
    expect(await modul.brojZahtjeva()).to.equal(1n);
  });

  it("K23: potvrda preuzimanja biljezi samo oznaku i ID zahtjeva", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 2);
    await modul.connect(igrac).zatraziNagradu(1);
    expect(modul.interface.getEvent("PreuzimanjePotvrdjeno")!.inputs.length).to.equal(1);
    await expect(modul.connect(administrator).potvrdiPreuzimanje(1))
      .to.emit(modul, "PreuzimanjePotvrdjeno").withArgs(1n);
    expect(await modul.dohvatiZahtjev(1)).to.deep.equal([igrac.address, 1n, true]);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await token.totalSupply()).to.equal(4n);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(1n);
  });

  it("K24: vec preuzeta nagrada ne moze se ponovno potvrditi", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    await modul.connect(administrator).potvrdiPreuzimanje(1);
    await expect(modul.connect(administrator).potvrdiPreuzimanje(1))
      .to.be.revertedWith("Nagrada je vec preuzeta");
    expect((await modul.dohvatiZahtjev(1)).preuzeto).to.equal(true);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(0n);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await token.totalSupply()).to.equal(4n);
  });

  it("K25: igrac ne moze potvrditi tudje preuzimanje", async function () {
    const { modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    await expect(modul.connect(drugiIgrac).potvrdiPreuzimanje(1))
      .to.be.revertedWith("Nisi administrator");
    expect((await modul.dohvatiZahtjev(1)).preuzeto).to.equal(false);
  });

  it("K26: ispravak prije potvrde zamjenjuje pobjednika i rezultat", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).prijaviSudionika(1, drugiIgrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, 3);
    await modul.connect(administrator).unesiRezultat(1, drugiIgrac.address, 4);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", drugiIgrac.address, 4n, false]);
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(0n);
  });

  it("K27: nakon potvrde nije moguce promijeniti pobjednika ni rezultat", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await expect(modul.connect(administrator).unesiRezultat(1, drugiIgrac.address, 4))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, 3n, true]);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
  });

  it("K28: prvi unos rezultata zatvara prijave i prije potvrde", async function () {
    const { modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, 3);
    await expect(modul.connect(administrator).prijaviSudionika(1, drugiIgrac.address))
      .to.be.revertedWith("Rezultat je vec unesen");
    expect(await modul.jeSudionik(1, drugiIgrac.address)).to.equal(false);
    expect((await modul.dohvatiTurnir(1)).potvrdjen).to.equal(false);
  });

  it("K29: rezultat dogadjaja i stanja sadrzi samo broj i adresu pobjednika", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    expect(modul.interface.getEvent("RezultatUnesen")!.inputs.length).to.equal(3);
    await expect(modul.connect(administrator).unesiRezultat(1, igrac.address, 3))
      .to.emit(modul, "RezultatUnesen").withArgs(1n, igrac.address, 3n);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, 3n, false]);
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K32: nagrada sa zalihom nula ne nastaje", async function () {
    const { modul, administrator } = await networkHelpers.loadFixture(povezaniUgovori);
    await expect(modul.connect(administrator).dodajNagradu("Nagrada", 1, 0))
      .to.be.revertedWith("Zaliha mora biti veca od nule");
    expect(await modul.brojNagrada()).to.equal(0n);
  });

  it("K34: rezultat nula je valjan i pobjednik dobiva 10 BOD", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await modul.connect(administrator).unesiRezultat(1, igrac.address, 0);
    await modul.connect(administrator).potvrdiPobjednika(1);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, 0n, true]);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
  });

  it("K36: potvrda bez rezultata ne mijenja turnir ni BOD", async function () {
    const { token, modul, administrator, igrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await modul.connect(administrator).otvoriTurnir("Turnir");
    await modul.connect(administrator).prijaviSudionika(1, igrac.address);
    await expect(modul.connect(administrator).potvrdiPobjednika(1))
      .to.be.revertedWith("Rezultat nije unesen");
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", ethers.ZeroAddress, 0n, false]);
    expect(await token.balanceOf(igrac.address)).to.equal(0n);
    expect(await token.totalSupply()).to.equal(0n);
  });

  it("K37: nakon potvrde nije moguce prijaviti novog sudionika", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await expect(modul.connect(administrator).prijaviSudionika(1, drugiIgrac.address))
      .to.be.revertedWith("Pobjednik je vec potvrdjen");
    expect(await modul.jeSudionik(1, drugiIgrac.address)).to.equal(false);
    expect(await modul.dohvatiTurnir(1)).to.deep.equal(["Turnir", igrac.address, 3n, true]);
    expect(await token.balanceOf(igrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(10n);
  });

  it("K41: pri zadnjem komadu samo prvi od dva igraca stvara zahtjev", async function () {
    const { token, modul, administrator, igrac, drugiIgrac } = await networkHelpers.loadFixture(povezaniUgovori);
    await pobjeda(modul, administrator, igrac);
    await pobjeda(modul, administrator, drugiIgrac);
    await modul.connect(administrator).dodajNagradu("Nagrada", 6, 1);
    await modul.connect(igrac).zatraziNagradu(1);
    await expect(modul.connect(drugiIgrac).zatraziNagradu(1))
      .to.be.revertedWith("Nagrada nije dostupna");
    expect(await modul.brojZahtjeva()).to.equal(1n);
    expect(await modul.dohvatiZahtjev(1)).to.deep.equal([igrac.address, 1n, false]);
    expect((await modul.dohvatiNagradu(1)).preostalaZaliha).to.equal(0n);
    expect(await token.balanceOf(igrac.address)).to.equal(4n);
    expect(await token.balanceOf(drugiIgrac.address)).to.equal(10n);
    expect(await token.totalSupply()).to.equal(14n);
  });
});
