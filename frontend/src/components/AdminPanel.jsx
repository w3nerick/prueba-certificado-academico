import { useState } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "../lib/contract";

const DEFAULT_ADMIN_ROLE =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

export function AdminPanel() {
  const { address } = useAccount();
  const { data: isAdmin } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "hasRole",
    args: address ? [DEFAULT_ADMIN_ROLE, address] : undefined,
    query: { enabled: Boolean(address) },
  });

  const { writeContract, data: txHash, isPending, error } = useWriteContract();
  const { isLoading: isMining, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const [instAddr, setInstAddr] = useState("");
  const [instName, setInstName] = useState("");

  const onRegister = (e) => {
    e.preventDefault();
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "registerInstitution",
      args: [instAddr, instName],
    });
  };

  const onRemove = () => {
    if (!instAddr) return;
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "removeInstitution",
      args: [instAddr],
    });
  };

  return (
    <div className="panel">
      <h2>Panel de Administración</h2>
      <p className="panel-sub">
        Registra o remueve instituciones autorizadas a emitir certificados.
      </p>

      {!isAdmin && (
        <div className="alert info">
          Tu wallet no tiene el rol <code>DEFAULT_ADMIN_ROLE</code>. Solo el deployer del
          contrato puede administrar instituciones.
        </div>
      )}

      <form onSubmit={onRegister} className="form-grid" style={{ marginTop: 16 }}>
        <div>
          <label>Dirección de institución</label>
          <input
            placeholder="0x…"
            value={instAddr}
            onChange={(e) => setInstAddr(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Nombre</label>
          <input
            placeholder="Ej: Universidad Nacional"
            value={instName}
            onChange={(e) => setInstName(e.target.value)}
            required
          />
        </div>
        <div className="full actions">
          <button type="submit" disabled={!isAdmin || isPending || isMining}>
            Registrar institución
          </button>
          <button
            type="button"
            className="ghost"
            onClick={onRemove}
            disabled={!isAdmin || isPending || isMining}
          >
            Remover institución
          </button>
        </div>
      </form>

      {error && <div className="alert error">{error.shortMessage || error.message}</div>}
      {isSuccess && (
        <div className="alert success">Transacción confirmada. Tx: <span className="hash">{txHash}</span></div>
      )}
    </div>
  );
}
