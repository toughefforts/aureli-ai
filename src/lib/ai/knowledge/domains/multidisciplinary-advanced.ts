import type { VerifiedKnowledgeEntry } from '../knowledge-vault';

export const MULTIDISCIPLINARY_ADVANCED_KNOWLEDGE: VerifiedKnowledgeEntry[] = [
  {
    title: 'Quantum Computing: Qubits, Superposition, Entanglement & Shor/Grover',
    category: 'quantum-computing',
    tags: ['quantum', 'qubit', 'superposition', 'entanglement', 'shor', 'grover', 'क्वांटम', 'कंप्यूटिंग', 'क्यूबिट'],
    source: 'AURELI Quantum Science Repository',
    retrievedAt: '2026-11-26',
    summary:
      'Quantum computing uses quantum bits (qubits) that exist in coherent superposition and entanglement to solve specific algebraic and search problems exponentially or quadratically faster than classical computers.',
    verifiedFacts: [
      'A qubit state |ψ⟩ = α|0⟩ + β|1⟩ holds complex probability amplitudes where |α|² + |β|² = 1.',
      'Grover algorithm achieves O(√N) quadratic speedup for unstructured search compared to O(N) classical search.',
      'Shor algorithm factors large integers in polynomial time, motivating post-quantum cryptography (ML-KEM / ML-DSA).',
      'हिंदी में: क्वांटम कंप्यूटर पारंपरिक बिट्स (0 या 1) की जगह क्यूबिट्स का उपयोग करते हैं, जो सुपरपोज़िशन के कारण एक साथ 0 और 1 दोनों अवस्थाओं में रह सकते हैं।',
    ],
    confidence: 0.99,
  },
  {
    title: 'Astrophysics: Black Holes, Event Horizon, Hawking Radiation & Dark Matter',
    category: 'astrophysics',
    tags: ['black hole', 'event horizon', 'hawking', 'dark matter', 'galaxy', 'space', 'ब्लैक होल', 'अंतरिक्ष', 'ब्रह्मांड', 'तारे'],
    source: 'AURELI Astrophysics & Cosmology Reference',
    retrievedAt: '2026-11-26',
    summary:
      'Black holes are regions of spacetime where gravitational curvature prevents even light from escaping beyond the Schwarzschild event horizon.',
    verifiedFacts: [
      'The Schwarzschild radius is r_s = 2GM / c², proportional to the mass of the black hole.',
      'Hawking radiation predicts quantum vacuum fluctuations near the event horizon cause black holes to slowly emit thermal radiation.',
      'Dark matter (~27% of cosmic energy density) explains flat galactic rotation curves and gravitational lensing.',
      'हिंदी में: ब्लैक होल अंतरिक्ष का वह क्षेत्र है जहाँ गुरुत्वाकर्षण इतना अधिक होता है कि प्रकाश भी उसके इवेंट होराइज़न से बाहर नहीं निकल सकता।',
    ],
    confidence: 0.99,
  },
  {
    title: 'Neuroscience & Artificial Neural Networks: Synaptic Plasticity',
    category: 'neuroscience',
    tags: ['brain', 'neuron', 'synapse', 'neuroscience', 'plasticity', 'मस्तिष्क', 'न्यूरॉन', 'दिमाग'],
    source: 'AURELI Cognitive Science Vault',
    retrievedAt: '2026-11-26',
    summary:
      'Biological intelligence learns through Hebbian synaptic plasticity ("neurons that fire together wire together"), inspiring modern artificial neural networks and attention mechanisms.',
    verifiedFacts: [
      'The human brain contains roughly 86 billion neurons connected by over 100 trillion synapses while consuming only ~20 watts of power.',
      'Long-Term Potentiation (LTP) strengthens synaptic connections with repeated co-activation, forming the biological basis of memory.',
      'हिंदी में: मानव मस्तिष्क में लगभग 86 अरब न्यूरॉन्स होते हैं जो मात्र 20 वाट ऊर्जा में जटिल सोच, स्मृति और सीखने की क्षमता प्रदान करते हैं।',
    ],
    confidence: 0.99,
  },
];
