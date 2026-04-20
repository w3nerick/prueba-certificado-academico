const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("PruebaCertificadoAcademico", function () {
  let contract, admin, institution, otherInstitution, student, attacker;

  const CEDULA = "12345678";
  const hashCedulaFor = async (c, addr) =>
    ethers.keccak256(ethers.solidityPacked(["string", "address"], [c, addr]));

  beforeEach(async function () {
    [admin, institution, otherInstitution, student, attacker] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("PruebaCertificadoAcademico");
    contract = await Factory.deploy(admin.address);
    await contract.waitForDeployment();
  });

  describe("deployment", function () {
    it("asigna DEFAULT_ADMIN_ROLE al admin", async function () {
      const DEFAULT_ADMIN_ROLE = ethers.ZeroHash;
      expect(await contract.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.equal(true);
    });

    it("rechaza admin 0x0", async function () {
      const Factory = await ethers.getContractFactory("PruebaCertificadoAcademico");
      await expect(Factory.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        contract,
        "InvalidAddress"
      );
    });

    it("nombre y simbolo correctos", async function () {
      expect(await contract.name()).to.equal("Prueba de Certificado Academico");
      expect(await contract.symbol()).to.equal("PCA");
    });
  });

  describe("registro de instituciones", function () {
    it("admin puede registrar institucion", async function () {
      await expect(contract.registerInstitution(institution.address, "Universidad X"))
        .to.emit(contract, "InstitutionRegistered")
        .withArgs(institution.address, "Universidad X");

      const inst = await contract.institutions(institution.address);
      expect(inst.name).to.equal("Universidad X");
      expect(inst.active).to.equal(true);
    });

    it("no-admin no puede registrar", async function () {
      await expect(
        contract.connect(attacker).registerInstitution(institution.address, "X")
      ).to.be.reverted;
    });

    it("admin puede remover institucion", async function () {
      await contract.registerInstitution(institution.address, "U");
      await expect(contract.removeInstitution(institution.address))
        .to.emit(contract, "InstitutionRemoved")
        .withArgs(institution.address);

      const inst = await contract.institutions(institution.address);
      expect(inst.active).to.equal(false);
    });
  });

  describe("emision de certificados", function () {
    beforeEach(async function () {
      await contract.registerInstitution(institution.address, "Universidad X");
    });

    it("institucion emite correctamente", async function () {
      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await expect(
        contract
          .connect(institution)
          .issueCertificate(
            student.address,
            cedulaHash,
            "Juan Perez",
            "Licenciatura",
            "Sobresaliente",
            ""
          )
      )
        .to.emit(contract, "CertificateIssued")
        .withArgs(1n, student.address, institution.address, cedulaHash, "Licenciatura");

      expect(await contract.ownerOf(1)).to.equal(student.address);
      expect(await contract.totalCertificates()).to.equal(1n);
    });

    it("rechaza emision de no-institucion", async function () {
      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await expect(
        contract
          .connect(attacker)
          .issueCertificate(student.address, cedulaHash, "X", "Y", "", "")
      ).to.be.revertedWithCustomError(contract, "NotInstitution");
    });

    it("cierra bypass: rol otorgado por grantRole directo no basta sin active", async function () {
      // admin otorga el rol via AccessControl low-level, saltando registerInstitution
      const INSTITUTION_ROLE = await contract.INSTITUTION_ROLE();
      await contract.grantRole(INSTITUTION_ROLE, otherInstitution.address);

      expect(await contract.hasRole(INSTITUTION_ROLE, otherInstitution.address)).to.equal(true);

      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await expect(
        contract
          .connect(otherInstitution)
          .issueCertificate(student.address, cedulaHash, "X", "Y", "", "")
      ).to.be.revertedWithCustomError(contract, "InstitutionNotActive");
    });

    it("rechaza campos vacios", async function () {
      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await expect(
        contract
          .connect(institution)
          .issueCertificate(student.address, ethers.ZeroHash, "X", "Y", "", "")
      ).to.be.revertedWithCustomError(contract, "EmptyField");

      await expect(
        contract
          .connect(institution)
          .issueCertificate(student.address, cedulaHash, "", "Y", "", "")
      ).to.be.revertedWithCustomError(contract, "EmptyField");

      await expect(
        contract
          .connect(institution)
          .issueCertificate(student.address, cedulaHash, "X", "", "", "")
      ).to.be.revertedWithCustomError(contract, "EmptyField");
    });
  });

  describe("soulbound", function () {
    beforeEach(async function () {
      await contract.registerInstitution(institution.address, "U");
      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await contract
        .connect(institution)
        .issueCertificate(student.address, cedulaHash, "Juan", "Curso", "A", "");
    });

    it("transferFrom revierte", async function () {
      await expect(
        contract.connect(student).transferFrom(student.address, attacker.address, 1)
      ).to.be.revertedWithCustomError(contract, "SoulboundTokenNonTransferable");
    });

    it("safeTransferFrom revierte", async function () {
      await expect(
        contract
          .connect(student)
          ["safeTransferFrom(address,address,uint256)"](student.address, attacker.address, 1)
      ).to.be.revertedWithCustomError(contract, "SoulboundTokenNonTransferable");
    });

    it("approve revierte", async function () {
      await expect(
        contract.connect(student).approve(attacker.address, 1)
      ).to.be.revertedWithCustomError(contract, "SoulboundTokenNonTransferable");
    });

    it("setApprovalForAll revierte", async function () {
      await expect(
        contract.connect(student).setApprovalForAll(attacker.address, true)
      ).to.be.revertedWithCustomError(contract, "SoulboundTokenNonTransferable");
    });
  });

  describe("revocacion", function () {
    beforeEach(async function () {
      await contract.registerInstitution(institution.address, "U");
      const cedulaHash = await hashCedulaFor(CEDULA, await contract.getAddress());
      await contract
        .connect(institution)
        .issueCertificate(student.address, cedulaHash, "Juan", "Curso", "A", "");
    });

    it("emisor puede revocar", async function () {
      await expect(contract.connect(institution).revokeCertificate(1, "Plagio"))
        .to.emit(contract, "CertificateRevoked")
        .withArgs(1n, institution.address, "Plagio");

      expect(await contract.isValid(1)).to.equal(false);
      const [cert, reason] = await contract.getCertificate(1);
      expect(cert.revoked).to.equal(true);
      expect(reason).to.equal("Plagio");
    });

    it("otra institucion no puede revocar", async function () {
      await contract.registerInstitution(otherInstitution.address, "Otra");
      await expect(
        contract.connect(otherInstitution).revokeCertificate(1, "X")
      ).to.be.revertedWithCustomError(contract, "NotIssuingInstitution");
    });

    it("no se puede revocar dos veces", async function () {
      await contract.connect(institution).revokeCertificate(1, "X");
      await expect(
        contract.connect(institution).revokeCertificate(1, "Y")
      ).to.be.revertedWithCustomError(contract, "AlreadyRevoked");
    });

    it("revocar cert inexistente falla", async function () {
      await expect(
        contract.connect(institution).revokeCertificate(999, "X")
      ).to.be.revertedWithCustomError(contract, "CertificateDoesNotExist");
    });
  });

  describe("consultas", function () {
    beforeEach(async function () {
      await contract.registerInstitution(institution.address, "U");
      const addr = await contract.getAddress();
      const h1 = await hashCedulaFor("11111111", addr);
      const h2 = await hashCedulaFor("22222222", addr);
      await contract.connect(institution).issueCertificate(student.address, h1, "Juan", "C1", "", "");
      await contract.connect(institution).issueCertificate(student.address, h2, "Juan", "C2", "", "");
    });

    it("getCertificatesByStudent retorna los IDs", async function () {
      const ids = await contract.getCertificatesByStudent(student.address);
      expect(ids.map((x) => Number(x))).to.deep.equal([1, 2]);
    });

    it("getCertificatesByCedula retorna el ID correcto", async function () {
      const h = await hashCedulaFor("11111111", await contract.getAddress());
      const ids = await contract.getCertificatesByCedula(h);
      expect(ids.length).to.equal(1);
      expect(Number(ids[0])).to.equal(1);
    });

    it("verifyOwnership acepta cedula correcta, rechaza incorrecta", async function () {
      expect(await contract.verifyOwnership(1, "11111111")).to.equal(true);
      expect(await contract.verifyOwnership(1, "00000000")).to.equal(false);
    });

    it("verifyOwnership retorna false si revocado", async function () {
      await contract.connect(institution).revokeCertificate(1, "X");
      expect(await contract.verifyOwnership(1, "11111111")).to.equal(false);
    });

    it("hashCedula coincide con el hashing off-chain", async function () {
      const onChain = await contract.hashCedula("11111111");
      const offChain = await hashCedulaFor("11111111", await contract.getAddress());
      expect(onChain).to.equal(offChain);
    });
  });
});
