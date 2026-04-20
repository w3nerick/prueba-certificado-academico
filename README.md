# Prueba de Certificado Académico

Sistema unificado de emisión y verificación de certificados académicos **on-chain**, desplegado en **Paseo AssetHub** usando **PolkaVM** (`pallet-revive`).

Los certificados son **soulbound** (no transferibles) y quedan vinculados al estudiante a través del hash de su cédula (matrícula escolar o cédula profesional), preservando la privacidad de los datos sensibles.

## Características

- **Soulbound**: los certificados no se pueden transferir, vender ni regalar.
- **Vinculación por cédula**: se almacena solo el `keccak256` de la cédula; la verificación se hace proporcionando la cédula original.
- **Metadata on-chain**: barata, simple, sin dependencia de IPFS.
- **Roles**: administrador, instituciones emisoras, cualquier persona puede verificar.
- **Revocación**: solo la institución emisora puede revocar un certificado emitido por ella.
- **Consultas**: por ID, por dirección del estudiante o por cédula.

## Stack

| Capa | Herramienta |
|------|-------------|
| Red | Paseo AssetHub (testnet) |
| VM | PolkaVM vía `pallet-revive` |
| Compilador | `resolc` (Solidity → PolkaVM) |
| Framework | Hardhat + `@parity/hardhat-polkadot` |
| Contrato | OpenZeppelin ERC-721 soulbound |
| Frontend | Vite + React + wagmi + viem |
| Wallet | MetaMask (RPC EVM compatible) |

## Datos de red

- **RPC**: `https://testnet-passet-hub-eth-rpc.polkadot.io`
- **Chain ID**: `420420422`
- **Explorer**: https://blockscout-passet-hub.parity-testnet.parity.io
- **Faucet**: https://faucet.polkadot.io (seleccionar Paseo → AssetHub)

## Uso rápido

### 1. Instalar dependencias

```bash
npm install
cd frontend && npm install && cd ..
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
# edita .env y pega una clave privada de testnet
```

### 3. Compilar y desplegar

```bash
npm run compile
npm run deploy:paseo
```

La dirección del contrato se guarda en `deployed-address.json` y se copia al frontend.

### 4. Iniciar el frontend

```bash
cd frontend
npm run dev
```

Abre http://localhost:5173 y conecta MetaMask a la red Paseo AssetHub.

## Estructura

```
prueba-certificado-academico/
├── contracts/
│   └── PruebaCertificadoAcademico.sol
├── scripts/
│   └── deploy.js
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── components/
│       └── config/
├── hardhat.config.js
└── README.md
```

## Licencia

MIT
