import deployment from "../abi/PruebaCertificadoAcademico.json";
import { keccak256, toBytes } from "viem";

export const CONTRACT_ADDRESS = deployment.address;
export const CONTRACT_ABI = deployment.abi;
export const CONTRACT_CHAIN_ID = deployment.chainId;

export const isContractDeployed =
  CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000";

export const hashCedula = (cedula) => keccak256(toBytes(cedula.trim()));

export const shortAddress = (addr) =>
  addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";

export const formatDate = (timestamp) =>
  new Date(Number(timestamp) * 1000).toLocaleString();
