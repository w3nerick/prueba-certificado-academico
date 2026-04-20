import { useState } from "react";
import { usePublicClient } from "wagmi";
import { CONTRACT_ABI, CONTRACT_ADDRESS, hashCedula } from "../lib/contract";
import { CertificateCard } from "./CertificateCard";

export function VerifierPanel() {
  const publicClient = usePublicClient();
  const [tokenId, setTokenId] = useState("");
  const [cedula, setCedula] = useState("");
  const [result, setResult] = useState(null);
  const [certList, setCertList] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const lookupByCedula = async (e) => {
    e.preventDefault();
    setStatus(null);
    setResult(null);
    setCertList([]);
    if (!cedula) return;
    setLoading(true);
    try {
      const hash = hashCedula(cedula);
      const ids = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "getCertificatesByCedula",
        args: [hash],
      });
      if (ids.length === 0) {
        setStatus({ type: "info", text: "No se encontraron certificados para esta cédula." });
      } else {
        const certs = await Promise.all(
          ids.map(async (id) => {
            const [cert, reason] = await publicClient.readContract({
              address: CONTRACT_ADDRESS,
              abi: CONTRACT_ABI,
              functionName: "getCertificate",
              args: [id],
            });
            return { tokenId: id, cert, reason };
          })
        );
        setCertList(certs);
      }
    } catch (err) {
      setStatus({ type: "error", text: err.shortMessage || err.message });
    }
    setLoading(false);
  };

  const lookupById = async (e) => {
    e.preventDefault();
    setStatus(null);
    setResult(null);
    setCertList([]);
    if (!tokenId) return;
    setLoading(true);
    try {
      const [cert, reason] = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "getCertificate",
        args: [BigInt(tokenId)],
      });
      setResult({ tokenId: BigInt(tokenId), cert, reason });
    } catch (err) {
      setStatus({ type: "error", text: "Certificado no encontrado." });
    }
    setLoading(false);
  };

  return (
    <div className="panel">
      <h2>Verificador Público</h2>
      <p className="panel-sub">
        Verifica un certificado por ID o consulta todos los certificados asociados a una cédula.
      </p>

      <form onSubmit={lookupById} className="form-grid">
        <div>
          <label>Verificar por ID de certificado</label>
          <input
            placeholder="Ej: 1"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
          />
        </div>
        <div style={{ alignSelf: "end" }}>
          <button type="submit" disabled={loading}>Buscar por ID</button>
        </div>
      </form>

      <form onSubmit={lookupByCedula} className="form-grid" style={{ marginTop: 16 }}>
        <div>
          <label>Verificar por cédula / matrícula</label>
          <input
            placeholder="Número de cédula"
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
          />
        </div>
        <div style={{ alignSelf: "end" }}>
          <button type="submit" disabled={loading}>Buscar por cédula</button>
        </div>
      </form>

      {status && <div className={`alert ${status.type}`}>{status.text}</div>}
      {loading && <p className="muted" style={{ marginTop: 16 }}>Consultando cadena…</p>}

      {result && (
        <div style={{ marginTop: 16 }}>
          <CertificateCard
            tokenId={result.tokenId}
            cert={result.cert}
            revocationReason={result.reason}
          />
        </div>
      )}

      {certList.length > 0 && (
        <div style={{ marginTop: 16 }}>
          {certList.map(({ tokenId, cert, reason }) => (
            <CertificateCard
              key={tokenId.toString()}
              tokenId={tokenId}
              cert={cert}
              revocationReason={reason}
            />
          ))}
        </div>
      )}
    </div>
  );
}
