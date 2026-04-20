import { useState } from "react";
import { ConnectBar } from "./components/ConnectBar";
import { AdminPanel } from "./components/AdminPanel";
import { InstitutionPanel } from "./components/InstitutionPanel";
import { StudentPanel } from "./components/StudentPanel";
import { VerifierPanel } from "./components/VerifierPanel";
import { isContractDeployed, CONTRACT_ADDRESS } from "./lib/contract";

const TABS = [
  { id: "verify", label: "Verificar" },
  { id: "student", label: "Mis certificados" },
  { id: "institution", label: "Institución" },
  { id: "admin", label: "Administrador" },
];

export default function App() {
  const [tab, setTab] = useState("verify");

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <h1>Prueba de Certificado Académico</h1>
          <p>Registro unificado de certificados soulbound · Paseo AssetHub · PolkaVM</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="badge-network">Paseo AssetHub · 420420422</span>
          <ConnectBar />
        </div>
      </header>

      {!isContractDeployed && (
        <div className="alert info" style={{ marginBottom: 16 }}>
          Contrato aún no desplegado. Ejecuta <code>npm run deploy:paseo</code> desde la raíz
          del proyecto; la dirección se inyectará automáticamente en{" "}
          <code>frontend/src/abi/PruebaCertificadoAcademico.json</code>.
        </div>
      )}

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "verify" && <VerifierPanel />}
      {tab === "student" && <StudentPanel />}
      {tab === "institution" && <InstitutionPanel />}
      {tab === "admin" && <AdminPanel />}

      <footer className="footer">
        Contrato: <span className="hash">{CONTRACT_ADDRESS}</span>
        <br />
        Faucet:{" "}
        <a href="https://faucet.polkadot.io" target="_blank" rel="noreferrer">
          faucet.polkadot.io
        </a>{" "}
        · Explorer:{" "}
        <a
          href="https://blockscout-passet-hub.parity-testnet.parity.io"
          target="_blank"
          rel="noreferrer"
        >
          Blockscout Paseo AssetHub
        </a>
      </footer>
    </div>
  );
}
