require("@nomicfoundation/hardhat-toolbox");
require("@parity/hardhat-polkadot");
require("dotenv").config();

const PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
const PASEO_RPC_URL =
  process.env.PASEO_RPC_URL || "https://testnet-passet-hub-eth-rpc.polkadot.io";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.28",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  resolc: {
    compilerSource: "npm",
  },
  networks: {
    // Red EVM en memoria para tests unitarios (rapida, sin dependencias).
    hardhat: {},
    // Red de pruebas local PolkaVM (requiere `npx hardhat node` con plugin polkadot).
    localPolkaVM: {
      polkavm: true,
      url: "http://127.0.0.1:8545",
    },
    paseoAssetHub: {
      polkavm: true,
      url: PASEO_RPC_URL,
      chainId: 420420422,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
