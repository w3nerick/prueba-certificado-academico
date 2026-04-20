import { http, createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { paseoAssetHub } from "./chain";

export const wagmiConfig = createConfig({
  chains: [paseoAssetHub],
  connectors: [injected()],
  transports: {
    [paseoAssetHub.id]: http(),
  },
});
