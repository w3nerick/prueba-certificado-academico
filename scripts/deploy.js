const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("\n== Desplegando Prueba de Certificado Academico ==");
  console.log("Red:        ", hre.network.name);
  console.log("Deployer:   ", deployer.address);
  console.log("Balance:    ", hre.ethers.formatEther(balance), "PAS");

  if (balance === 0n) {
    throw new Error(
      "Saldo 0. Pide PAS de prueba en https://faucet.polkadot.io (Paseo AssetHub)."
    );
  }

  const Factory = await hre.ethers.getContractFactory("PruebaCertificadoAcademico");
  const contract = await Factory.deploy(deployer.address);
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("\nContrato desplegado en:", address);

  const deployment = {
    address,
    network: hre.network.name,
    chainId: Number(hre.network.config.chainId),
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(__dirname, "..", "deployed-address.json"),
    JSON.stringify(deployment, null, 2)
  );

  // Copiar ABI + direccion al frontend
  const artifact = await hre.artifacts.readArtifact("PruebaCertificadoAcademico");
  const abiDir = path.join(__dirname, "..", "frontend", "src", "abi");
  fs.mkdirSync(abiDir, { recursive: true });
  fs.writeFileSync(
    path.join(abiDir, "PruebaCertificadoAcademico.json"),
    JSON.stringify({ address, chainId: deployment.chainId, abi: artifact.abi }, null, 2)
  );

  console.log("ABI y direccion copiados a frontend/src/abi/\n");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
