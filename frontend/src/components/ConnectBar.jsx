import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { paseoAssetHub } from "../config/chain";
import { shortAddress } from "../lib/contract";

export function ConnectBar() {
  const { address, isConnected } = useAccount();
  const { connectors, connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  if (!isConnected) {
    const injectedConnector = connectors.find((c) => c.id === "injected") || connectors[0];
    return (
      <button onClick={() => connect({ connector: injectedConnector })} disabled={isPending}>
        {isPending ? "Conectando…" : "Conectar wallet"}
      </button>
    );
  }

  if (chainId !== paseoAssetHub.id) {
    return (
      <button className="ghost" onClick={() => switchChain({ chainId: paseoAssetHub.id })}>
        Cambiar a Paseo AssetHub
      </button>
    );
  }

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <span className="wallet-pill">
        {shortAddress(address)}
        <button
          onClick={() => disconnect()}
          style={{
            background: "transparent",
            border: 0,
            color: "var(--text-muted)",
            padding: 0,
            fontSize: 14,
            cursor: "pointer",
          }}
          title="Desconectar"
        >
          ×
        </button>
      </span>
    </div>
  );
}
