import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const SECURITY_CRYPTO_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'NIST Post-Quantum Cryptography: ML-KEM & ML-DSA',
    category: 'security-cryptography',
    tags: ['post-quantum', 'ml-kem', 'kyber', 'ml-dsa', 'dilithium', 'lattice', 'shor', 'nist', 'pqc'],
    source: 'AURELI Cryptographic Standards',
    retrievedAt: '2026-11-20',
    summary:
      'NIST standardized ML-KEM (FIPS 203, formerly Kyber) and ML-DSA (FIPS 204, formerly Dilithium) based on structured module-lattice hardness to resist Shor quantum factoring attacks.',
    verifiedFacts: [
      'ML-KEM relies on the Module Learning With Errors (MLWE) problem, which has no known polynomial-time quantum attack.',
      'Hybrid key exchange combines X25519 + ML-KEM-768 to defend against "Harvest Now, Decrypt Later" adversaries.',
      'ML-DSA provides quantum-resistant digital signatures without relying on RSA or ECDSA.',
    ],
    confidence: 0.99,
  },
  {
    title: 'AES-256-GCM Authenticated Encryption & Zero-Trust Vaults',
    category: 'security-cryptography',
    tags: ['aes-256-gcm', 'encryption', 'aead', 'iv', 'auth tag', 'zero trust', 'byok', 'vault'],
    source: 'AURELI Vault Security Architecture',
    retrievedAt: '2026-11-20',
    summary:
      'AES-256-GCM provides Authenticated Encryption with Associated Data (AEAD), guaranteeing both confidentiality and tamper-proof integrity in a single pass.',
    verifiedFacts: [
      'Every encryption operation must use a unique 96-bit cryptographically random IV; reusing an IV under the same key compromises GHASH authentication.',
      'A 128-bit authentication tag detects any single-bit modification to ciphertext before plaintext is ever returned.',
      'In Aureli, user BYOK credentials are encrypted at rest with AES-256-GCM and decrypted solely in transient request memory.',
    ],
    confidence: 0.99,
  },
  {
    title: 'Zero-Knowledge Proofs (zk-SNARKs) & Privacy-Preserving Verification',
    category: 'security-cryptography',
    tags: ['zero knowledge', 'zkp', 'zk-snark', 'zk-stark', 'privacy', 'cryptography', 'verifiable compute'],
    source: 'AURELI Cryptographic Research',
    retrievedAt: '2026-11-20',
    summary:
      'Zero-knowledge proofs allow a prover to convince a verifier that a computation or statement is valid without revealing any underlying secret inputs.',
    verifiedFacts: [
      'zk-SNARKs produce constant-size proofs (hundreds of bytes) verifiable in milliseconds regardless of computation size.',
      'zk-STARKs eliminate trusted setup ceremonies and rely on collision-resistant hash functions for post-quantum soundness.',
    ],
    confidence: 0.99,
  },
];
