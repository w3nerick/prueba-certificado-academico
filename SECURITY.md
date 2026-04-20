# Seguridad y Privacidad

Este documento describe consideraciones de seguridad del contrato y buenas prácticas operacionales de privacidad para quien despliegue y opere esta dApp.

---

## 1. Modelo de amenaza del contrato

### 1.1 Privilegios y confianza

- **`DEFAULT_ADMIN_ROLE`** (deployer): puede registrar y remover instituciones. Punto único de confianza. Si la cuenta es comprometida, un atacante puede registrar instituciones arbitrarias y por lo tanto emitir certificados válidos.
  - *Mitigación recomendada*: usar multisig (ej. Safe) como owner en producción.
- **`INSTITUTION_ROLE`**: puede emitir y revocar sus propios certificados. Si la llave de una institución se compromete, el admin debe llamar `removeInstitution(addr)` para revocar el rol. Los certificados ya emitidos por esa institución quedan, y solo esa institución puede revocarlos (incluso después de ser removida — intencional para permitir limpieza de fraudes descubiertos post-facto).

### 1.2 Bypass de `registerInstitution` cerrado

`issueCertificate` verifica **dos condiciones**:
1. `hasRole(INSTITUTION_ROLE, msg.sender)`
2. `institutions[msg.sender].active == true`

Esto impide que alguien con rol otorgado vía `AccessControl.grantRole` directo (saltando el flujo `registerInstitution`) pueda emitir. Ambas deben estar sincronizadas.

### 1.3 Soulbound estricto

- `_update` revierte toda transferencia entre cuentas (`from != 0 && to != 0`). Solo se permite mint (`from == 0`).
- `approve` y `setApprovalForAll` revierten siempre.
- No existe función externa de burn. Los certificados son permanentes; la revocación es un flag semántico, no destrucción del token.

### 1.4 Privacidad de la cédula

**Limitación conocida y documentada.** La cédula se almacena como:

```
keccak256(abi.encodePacked(cedula, address(contrato)))
```

El `address(this)` actúa como salt para evitar que rainbow tables sean reutilizables entre deploys. **Sin embargo**, dentro de un mismo deploy, cédulas numéricas cortas (8–10 dígitos) son vulnerables a fuerza bruta exhaustiva (≈10⁹–10¹⁰ hashes, alcanzable en horas con hardware común).

**Conclusión**: el hash de cédula ofrece obscurecimiento, **no confidencialidad**. No almacene cédulas a las que no querría que un verificador determinado pudiera mapear. Para privacidad fuerte, considere:
- Usar un HMAC con secreto por-institución (requiere que el verificador conozca el secreto).
- Esquema commit-reveal con nonce aleatorio del estudiante.
- Zero-knowledge proofs (fuera de alcance de este MVP).

### 1.5 Arrays sin paginación

`getCertificatesByStudent`, `getCertificatesByCedula` y `getCertificatesByIssuer` retornan arrays que crecen sin límite. Para view calls esto no es un problema de gas para el emisor, pero un cliente que itere sobre miles de certificados puede sufrir timeout de RPC. En producción, consultar vía eventos `CertificateIssued` con paginación es más escalable.

### 1.6 Reentrancy

`_safeMint` invoca `onERC721Received` en el destinatario si es un contrato. Todas las escrituras de estado de `issueCertificate` ocurren **antes** del mint. No hay lectura de estado después del mint. No hay camino explotable.

### 1.7 Integer overflow / timestamps

- `_nextTokenId` es `uint256`; wrap imposible en la práctica.
- `issuedAt` es `uint64`; válido hasta el año 2554.

---

## 2. Privacidad operacional

Esta sección aplica a **tu privacidad personal** al desarrollar, desplegar y operar el sistema.

### 2.1 Qué nunca debería filtrarse al repo

Estas ya están cubiertas por `.gitignore`:

- `.env`, cualquier `.env.*.local` (claves privadas, RPC custom).
- `node_modules/`, `artifacts/`, `cache/` (pueden contener paths absolutos tipo `/Users/...`).
- `.DS_Store`, `.vscode/`, `.idea/` (metadata del sistema operativo y editor).
- `deployed-address.json` (opcional — expone tu deploy; decide según tu caso).

Antes de cada commit, ejecuta:

```bash
git status
git diff --cached
```

Y revisa que no aparezcan rutas absolutas tipo `/Users/<tu-usuario>/…` ni emails.

### 2.2 Identidad en git

Este proyecto usa explícitamente un autor vía variables de entorno:

```bash
GIT_AUTHOR_NAME="w3nerick" \
GIT_AUTHOR_EMAIL="w3nerick@users.noreply.github.com" \
GIT_COMMITTER_NAME="w3nerick" \
GIT_COMMITTER_EMAIL="w3nerick@users.noreply.github.com" \
git commit -m "..."
```

**No configures `user.name` / `user.email` globales** con datos personales. El email `@users.noreply.github.com` es el alias privado oficial de GitHub y nunca expone tu email real.

### 2.3 Wallets y direcciones

- **Nunca uses una wallet que hayas usado en mainnet o en servicios que conozcan tu identidad real.**
- Crea una wallet **nueva y dedicada** solo para Paseo testnet (MetaMask → Add Account → guarda la frase semilla fuera del repo).
- La dirección del deployer queda pública en el explorer para siempre. Si alguna vez la linkeas con tu identidad real en otro contexto, todo el historial queda vinculado.

### 2.4 Exposición de IP

| Acción | A quién llega tu IP |
|---|---|
| `npm install` | registry.npmjs.org + CDNs |
| `git push` / `gh` CLI | github.com |
| `hardhat run deploy` | `testnet-passet-hub-eth-rpc.polkadot.io` (Parity) |
| Frontend leyendo certificados | mismo RPC (Parity) |
| MetaMask firmando tx | RPC configurado en tu MetaMask |

**Mitigaciones**:

- VPN para ocultar la IP residencial a Parity y npm.
- Correr un nodo local de Paseo AssetHub (avanzado, usa `polkadot-omni-node` o Zombienet).
- Usar un RPC alternativo si aparecen (actualmente Parity es la referencia).

### 2.5 Hardhat telemetry

Hardhat puede recolectar telemetría anónima. Se puede desactivar explícitamente:

```bash
echo "HARDHAT_TELEMETRY_CONSENT=false" >> .env
```

Este proyecto ya lo incluye en `.env.example`.

### 2.6 Metadata en transacciones

Todo lo que pases como `calldata` a `issueCertificate` queda **permanentemente visible** en la blockchain:

- `studentName`, `courseName`, `grade`, `extraData` → en claro, visibles en el explorer.
- `cedulaHash` → solo el hash, no la cédula.

**Por eso el contrato NO acepta la cédula en claro** — la recibe ya hasheada desde el frontend. Si se aceptara la cédula como string, quedaría expuesta en el historial de transacciones para siempre.

No incluyas en `studentName` o `extraData` información sensible adicional (teléfono, email, domicilio). Son campos públicos permanentes.

### 2.7 Sistema operativo (macOS)

- El proyecto no ejecuta código fuera de `node` / `npm` / `hardhat` / `vite`, todos estándar.
- No hay scripts de instalación custom que toquen tu sistema.
- Los únicos archivos creados fuera del repo son `~/.npm/`, `~/.hardhat/` (cachés estándar), creados por las herramientas de Node. Nada se escribe en `/etc`, `~/.ssh`, ni keychain.

---

## 3. Reporte de vulnerabilidades

Si encontrás una vulnerabilidad en el contrato o el frontend, por favor abrí un issue marcado como `security` en el repo. Para reporte privado, contactá a través de GitHub al usuario `w3nerick`.

**No abras PRs públicos con el detalle del exploit hasta que haya fix desplegado.**
