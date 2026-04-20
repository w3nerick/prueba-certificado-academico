import deployment from "../abi/PruebaCertificadoAcademico.json";
import { keccak256, encodePacked } from "viem";

export const CONTRACT_ADDRESS = deployment.address;
export const CONTRACT_ABI = deployment.abi;
export const CONTRACT_CHAIN_ID = deployment.chainId;

export const isContractDeployed =
  CONTRACT_ADDRESS && CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000";

/// Debe coincidir exactamente con PruebaCertificadoAcademico.hashCedula del contrato:
/// keccak256(abi.encodePacked(cedula, address(this))). El contract address actua
/// como salt: una misma cedula produce hashes distintos entre deploys, por lo que
/// rainbow tables no son reutilizables.
export const hashCedula = (cedula) =>
  keccak256(encodePacked(["string", "address"], [cedula.trim(), CONTRACT_ADDRESS]));

export const shortAddress = (addr) =>
  addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";

export const formatDate = (timestamp) =>
  new Date(Number(timestamp) * 1000).toLocaleString();
