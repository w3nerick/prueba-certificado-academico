import { useState } from "react";
import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { CONTRACT_ABI, CONTRACT_ADDRESS, hashCedula } from "../lib/contract";

export function InstitutionPanel() {
  const { address } = useAccount();
  const { writeContract, data: txHash, isPending, error } = useWriteContract();
  const { isLoading: isMining, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const { data: institution } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "institutions",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address) },
  });

  const isActiveInstitution = institution && institution[1] === true;

  const [student, setStudent] = useState("");
  const [cedula, setCedula] = useState("");
  const [studentName, setStudentName] = useState("");
  const [courseName, setCourseName] = useState("");
  const [grade, setGrade] = useState("");
  const [extra, setExtra] = useState("");

  const onIssue = (e) => {
    e.preventDefault();
    if (!student || !cedula || !studentName || !courseName) return;
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "issueCertificate",
      args: [student, hashCedula(cedula), studentName, courseName, grade, extra],
    });
  };

  return (
    <div className="panel">
      <h2>Panel de Institución</h2>
      <p className="panel-sub">
        Emite certificados soulbound vinculados al hash de la cédula del estudiante.
      </p>

      {!isActiveInstitution && (
        <div className="alert info">
          Tu wallet aún no está registrada como institución. El administrador debe
          llamar a <code>registerInstitution</code> con tu dirección antes de poder emitir.
        </div>
      )}

      <form onSubmit={onIssue} className="form-grid" style={{ marginTop: 16 }}>
        <div className="full">
          <label>Wallet del estudiante</label>
          <input
            placeholder="0x…"
            value={student}
            onChange={(e) => setStudent(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Cédula / Matrícula</label>
          <input
            placeholder="Número de cédula o matrícula"
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Nombre del estudiante</label>
          <input
            placeholder="Nombre completo"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Curso / Carrera</label>
          <input
            placeholder="Ej: Licenciatura en Informática"
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Calificación / Mención</label>
          <input
            placeholder="Ej: Sobresaliente"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
          />
        </div>
        <div className="full">
          <label>Datos adicionales (opcional)</label>
          <textarea
            placeholder="URL a PDF, hash de documento, notas, etc."
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
          />
        </div>
        <div className="full actions">
          <button type="submit" disabled={!isActiveInstitution || isPending || isMining}>
            {isPending || isMining ? "Emitiendo…" : "Emitir certificado"}
          </button>
        </div>
      </form>

      {error && <div className="alert error">{error.shortMessage || error.message}</div>}
      {isSuccess && (
        <div className="alert success">
          Certificado emitido. Tx:{" "}
          <span className="hash">{txHash}</span>
        </div>
      )}
    </div>
  );
}
