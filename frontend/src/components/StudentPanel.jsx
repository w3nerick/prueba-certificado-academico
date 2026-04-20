import { useState, useEffect } from "react";
import { useAccount, useReadContract, usePublicClient } from "wagmi";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "../lib/contract";
import { CertificateCard } from "./CertificateCard";

export function StudentPanel() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);

  const { data: tokenIds } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getCertificatesByStudent",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) },
  });

  useEffect(() => {
    if (!tokenIds || tokenIds.length === 0 || !publicClient) {
      setCertificates([]);
      return;
    }
    setLoading(true);
    (async () => {
      const results = await Promise.all(
        tokenIds.map(async (id) => {
          const [cert, reason] = await publicClient.readContract({
            address: CONTRACT_ADDRESS,
            abi: CONTRACT_ABI,
            functionName: "getCertificate",
            args: [id],
          });
          return { tokenId: id, cert, reason };
        })
      );
      setCertificates(results);
      setLoading(false);
    })();
  }, [tokenIds, publicClient]);

  return (
    <div className="panel">
      <h2>Mis Certificados</h2>
      <p className="panel-sub">
        Lista de certificados emitidos a la wallet conectada. Son soulbound: no se pueden transferir.
      </p>

      {!address && <p className="muted">Conecta tu wallet para ver tus certificados.</p>}
      {address && tokenIds && tokenIds.length === 0 && (
        <p className="muted">Esta wallet aún no tiene certificados emitidos.</p>
      )}
      {loading && <p className="muted">Cargando certificados…</p>}

      {certificates.map(({ tokenId, cert, reason }) => (
        <CertificateCard
          key={tokenId.toString()}
          tokenId={tokenId}
          cert={cert}
          revocationReason={reason}
        />
      ))}
    </div>
  );
}
