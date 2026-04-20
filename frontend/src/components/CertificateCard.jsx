import { formatDate, shortAddress } from "../lib/contract";

export function CertificateCard({ tokenId, cert, revocationReason, onRevoke, canRevoke }) {
  const valid = !cert.revoked;
  return (
    <div className="cert-card">
      <div className="cert-head">
        <div>
          <p className="cert-title">{cert.courseName}</p>
          <p className="cert-sub">
            Certificado #{tokenId?.toString()} · Emitido {formatDate(cert.issuedAt)}
          </p>
        </div>
        <span className={`pill ${valid ? "valid" : "revoked"}`}>
          {valid ? "Válido" : "Revocado"}
        </span>
      </div>

      <div className="cert-meta">
        <span>Estudiante: <strong>{cert.studentName}</strong></span>
        <span>Calificación: <strong>{cert.grade || "—"}</strong></span>
        <span>Wallet: <strong className="hash">{shortAddress(cert.student)}</strong></span>
        <span>Emisor: <strong className="hash">{shortAddress(cert.issuer)}</strong></span>
        <span className="full" style={{ gridColumn: "1 / -1" }}>
          Hash cédula: <strong className="hash">{cert.cedulaHash}</strong>
        </span>
        {cert.extraData && (
          <span style={{ gridColumn: "1 / -1" }}>
            Extra: <strong>{cert.extraData}</strong>
          </span>
        )}
        {!valid && revocationReason && (
          <span style={{ gridColumn: "1 / -1" }}>
            Motivo revocación: <strong>{revocationReason}</strong>
          </span>
        )}
      </div>

      {canRevoke && valid && onRevoke && (
        <div className="actions">
          <button className="danger" onClick={() => onRevoke(tokenId)}>
            Revocar
          </button>
        </div>
      )}
    </div>
  );
}
