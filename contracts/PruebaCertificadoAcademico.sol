// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title Prueba de Certificado Académico
/// @notice Registro unificado de certificados académicos soulbound en Paseo AssetHub (PolkaVM).
/// @dev Los certificados se emiten como NFTs ERC-721 no transferibles. La cédula del estudiante
///      (matrícula escolar o cédula profesional) se almacena exclusivamente como hash keccak256,
///      por lo que la verificación requiere conocer la cédula original.
contract PruebaCertificadoAcademico is ERC721, AccessControl {
    bytes32 public constant INSTITUTION_ROLE = keccak256("INSTITUTION_ROLE");

    struct Certificate {
        bytes32 cedulaHash;     // keccak256 de la cedula/matricula del estudiante
        address student;        // wallet del estudiante
        address issuer;         // institucion emisora
        string studentName;     // nombre publico del estudiante
        string courseName;      // nombre del curso, carrera o programa
        string grade;           // calificacion, nivel o mencion
        uint64 issuedAt;        // timestamp de emision
        bool revoked;           // true si fue revocado
        string extraData;       // campo libre: URL opcional, nota, hash de PDF, etc
    }

    struct Institution {
        string name;
        bool active;
        uint64 registeredAt;
    }

    uint256 private _nextTokenId = 1;

    mapping(uint256 => Certificate) private _certificates;
    mapping(uint256 => string) private _revocationReasons;
    mapping(address => Institution) public institutions;
    mapping(address => uint256[]) private _certificatesByStudent;
    mapping(bytes32 => uint256[]) private _certificatesByCedula;
    mapping(address => uint256[]) private _certificatesByIssuer;

    event InstitutionRegistered(address indexed institution, string name);
    event InstitutionRemoved(address indexed institution);
    event CertificateIssued(
        uint256 indexed tokenId,
        address indexed student,
        address indexed issuer,
        bytes32 cedulaHash,
        string courseName
    );
    event CertificateRevoked(uint256 indexed tokenId, address indexed issuer, string reason);

    error NotInstitution();
    error InstitutionNotActive();
    error CertificateDoesNotExist();
    error AlreadyRevoked();
    error NotIssuingInstitution();
    error SoulboundTokenNonTransferable();
    error InvalidAddress();
    error EmptyField();

    constructor(address admin) ERC721("Prueba de Certificado Academico", "PCA") {
        if (admin == address(0)) revert InvalidAddress();
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    // ---------- Administracion de instituciones ----------

    function registerInstitution(address institution, string calldata name)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        if (institution == address(0)) revert InvalidAddress();
        if (bytes(name).length == 0) revert EmptyField();

        institutions[institution] = Institution({
            name: name,
            active: true,
            registeredAt: uint64(block.timestamp)
        });
        _grantRole(INSTITUTION_ROLE, institution);

        emit InstitutionRegistered(institution, name);
    }

    function removeInstitution(address institution) external onlyRole(DEFAULT_ADMIN_ROLE) {
        institutions[institution].active = false;
        _revokeRole(INSTITUTION_ROLE, institution);
        emit InstitutionRemoved(institution);
    }

    // ---------- Emision y revocacion ----------

    /// @notice Emite un certificado soulbound vinculado al hash de la cedula del estudiante.
    /// @param student Direccion del estudiante (recibe el NFT).
    /// @param cedulaHash keccak256 de la cedula/matricula (calcular off-chain para preservar privacidad).
    /// @param studentName Nombre visible del estudiante.
    /// @param courseName Nombre del curso, carrera o programa.
    /// @param grade Calificacion, nivel o mencion obtenida.
    /// @param extraData Campo libre para URL, nota o hash de documento auxiliar.
    /// @return tokenId Identificador del certificado emitido.
    function issueCertificate(
        address student,
        bytes32 cedulaHash,
        string calldata studentName,
        string calldata courseName,
        string calldata grade,
        string calldata extraData
    ) external returns (uint256 tokenId) {
        if (!hasRole(INSTITUTION_ROLE, msg.sender)) revert NotInstitution();
        if (!institutions[msg.sender].active) revert InstitutionNotActive();
        if (student == address(0)) revert InvalidAddress();
        if (cedulaHash == bytes32(0)) revert EmptyField();
        if (bytes(studentName).length == 0) revert EmptyField();
        if (bytes(courseName).length == 0) revert EmptyField();

        tokenId = _nextTokenId++;

        _certificates[tokenId] = Certificate({
            cedulaHash: cedulaHash,
            student: student,
            issuer: msg.sender,
            studentName: studentName,
            courseName: courseName,
            grade: grade,
            issuedAt: uint64(block.timestamp),
            revoked: false,
            extraData: extraData
        });

        _certificatesByStudent[student].push(tokenId);
        _certificatesByCedula[cedulaHash].push(tokenId);
        _certificatesByIssuer[msg.sender].push(tokenId);

        _safeMint(student, tokenId);

        emit CertificateIssued(tokenId, student, msg.sender, cedulaHash, courseName);
    }

    function revokeCertificate(uint256 tokenId, string calldata reason) external {
        Certificate storage cert = _certificates[tokenId];
        if (cert.student == address(0)) revert CertificateDoesNotExist();
        if (cert.issuer != msg.sender) revert NotIssuingInstitution();
        if (cert.revoked) revert AlreadyRevoked();

        cert.revoked = true;
        _revocationReasons[tokenId] = reason;

        emit CertificateRevoked(tokenId, msg.sender, reason);
    }

    // ---------- Consultas publicas ----------

    function getCertificate(uint256 tokenId)
        external
        view
        returns (Certificate memory cert, string memory revocationReason)
    {
        cert = _certificates[tokenId];
        if (cert.student == address(0)) revert CertificateDoesNotExist();
        revocationReason = _revocationReasons[tokenId];
    }

    /// @notice Verifica si un certificado es valido (existe y no esta revocado).
    function isValid(uint256 tokenId) external view returns (bool) {
        Certificate storage cert = _certificates[tokenId];
        return cert.student != address(0) && !cert.revoked;
    }

    /// @notice Verifica que la cedula provista pertenece al titular del certificado.
    /// @param tokenId Id del certificado.
    /// @param cedulaPlain Cedula en texto plano (no se almacena, solo se hashea y compara).
    function verifyOwnership(uint256 tokenId, string calldata cedulaPlain)
        external
        view
        returns (bool)
    {
        Certificate storage cert = _certificates[tokenId];
        if (cert.student == address(0)) return false;
        return cert.cedulaHash == keccak256(bytes(cedulaPlain)) && !cert.revoked;
    }

    function getCertificatesByStudent(address student) external view returns (uint256[] memory) {
        return _certificatesByStudent[student];
    }

    function getCertificatesByCedula(bytes32 cedulaHash) external view returns (uint256[] memory) {
        return _certificatesByCedula[cedulaHash];
    }

    function getCertificatesByIssuer(address issuer) external view returns (uint256[] memory) {
        return _certificatesByIssuer[issuer];
    }

    function totalCertificates() external view returns (uint256) {
        return _nextTokenId - 1;
    }

    /// @notice Esquema canonico de hashing para cedulas. Incluye `address(this)` como salt
    ///         para impedir que rainbow tables de cedulas sean reutilizables entre deploys.
    /// @dev Este es el hash que debe almacenarse en `Certificate.cedulaHash`. El frontend
    ///      debe reproducir exactamente `keccak256(abi.encodePacked(cedula, address(contract)))`.
    function hashCedula(string calldata cedula) external view returns (bytes32) {
        return keccak256(abi.encodePacked(cedula, address(this)));
    }

    // ---------- Soulbound ----------

    /// @dev Override del hook de transferencia. Se permite mint (from == 0) y burn (to == 0),
    ///      pero cualquier transferencia entre cuentas se bloquea.
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert SoulboundTokenNonTransferable();
        }
        return super._update(to, tokenId, auth);
    }

    function approve(address, uint256) public pure override {
        revert SoulboundTokenNonTransferable();
    }

    function setApprovalForAll(address, bool) public pure override {
        revert SoulboundTokenNonTransferable();
    }

    // ---------- Interfaces ----------

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
