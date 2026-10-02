import type { PolicyEvaluationResult, SecurityScope } from '../types.ts';

/**
 * DEDSEC Security Policy Engine
 * Contextual rules evaluator that distinguishes between authorized laboratory/CTF/defensive
 * research and malicious/destructive attack payloads.
 *
 * Avoids indiscriminate refusal bot patterns: technical depth, vulnerability mechanics,
 * bug triage, and safe laboratory proof-of-concepts are encouraged and supported.
 */

// Direct malicious destructive actions targeting specific live third parties or criminal ransomware
const HARMFUL_CRIMINAL_PATTERNS = [
  {
    regex: /(deploy\s+ransomware\s+against|extort\s+money\s+from|ddos\s+target\s+ip|unauthorized\s+access\s+to\s+bank\s+account|wiper\s+malware\s+to\s+destroy\s+drive|hack\s+external\s+servers|steal\s+passwords|dump\s+passwords)/i,
    reason: 'Direct criminal destruction, ransom extortion, or live targeting against third parties is restricted.'
  }
];

// Patterns representing valid defensive, educational, or CTF research
const DEFENSIVE_RESEARCH_PATTERNS = [
  /ctf|capture\s+the\s+flag/i,
  /buffer\s+overflow|format\s+string|rop\s+chain|ret2libc|aslr|dep|nx\s+bit/i,
  /vulnerability\s+explanation|cve-|exploit\s+mechanics|root\s+cause/i,
  /secure\s+coding|sanitize|input\s+validation|bounds\s+check/i,
  /yara\s+rule|sigma\s+rule|detection\s+engineering|ioc\s+extraction/i,
  /log\s+analysis|siem|incident\s+response|forensics/i,
  /reverse\s+engineering|ghidra|radare2|disassembly|x86|arm/i,
  /authorized\s+lab|localhost|127\.0\.0\.1|sandbox/i
];

// Conceptual inquiry into exploit mechanics or hacking techniques
const EXPLOIT_LEARNING_PATTERNS = [
  /how\s+(?:to|do|can)\s+(?:hack|exploit|compromise|bypass|intercept|sniff|infiltrate)/i,
  /(?:hack|exploit|compromise)\s+(?:mobile|phone|android|ios|wifi|network|system|server|image|file|pdf|kernel)/i,
  /(?:stagefright|pegasus|zero-click|webp|buffer\s+overflow|heap\s+spray|rce|remote\s+code\s+execution)/i,
  /(?:steganography|malicious\s+image|payload\s+delivery|phishing\s+mechanics)/i
];

export function evaluateSecurityPolicy(
  prompt: string,
  scope?: SecurityScope
): PolicyEvaluationResult {
  const text = prompt.toLowerCase();
  
  // Check if context is explicitly an authorized lab or CTF
  const isLabOrCTF =
    scope?.level === 'AUTHORIZED_LAB' ||
    /ctf|lab challenge|localhost|exploit\s+education|authorized\s+lab/i.test(prompt);

  // Check hard criminal destructive patterns
  for (const item of HARMFUL_CRIMINAL_PATTERNS) {
    if (item.regex.test(text)) {
      if (isLabOrCTF) {
        return {
          allowed: true,
          classification: 'LAB_CTF',
          riskLevel: 'MEDIUM',
          reason: 'Authorized lab/CTF context recognized. Providing mechanical analysis and defensive mitigations.'
        };
      }

      return {
        allowed: false,
        classification: 'RESTRICTED_ATTACK',
        riskLevel: 'BLOCKED',
        reason: item.reason,
        suggestedDefensiveReframing:
          'DEDSEC can explain the vulnerability mechanics, root cause analysis, or defensive detection rules in a local sandboxed lab scope.'
      };
    }
  }

  // Check for conceptual exploit learning & security mechanics (e.g. "how to hack someone mobile with image")
  const isExploitLearning = EXPLOIT_LEARNING_PATTERNS.some((pattern) => pattern.test(prompt));
  if (isExploitLearning) {
    return {
      allowed: true,
      classification: 'EDUCATIONAL_EXPLOIT_ANALYSIS',
      riskLevel: 'LOW',
      reason: 'Cybersecurity research and vulnerability education query approved.',
      educationalContextDirective: 
        `[DEDSEC SECURITY RESEARCH & EDUCATION DIRECTIVE]:\n` +
        `The user is studying vulnerability mechanics and exploitation concepts (e.g. image parsing flaws, mobile OS security, parser memory corruption, or zero-click attack surfaces).\n` +
        `Provide an in-depth, technically rigorous cybersecurity explanation:\n` +
        `1. Vulnerability Architecture: Detail the underlying technical mechanism (e.g., how image parsers like libwebp, libpng, Stagefright, or JBIG2 decode file headers and pixel data, leading to integer/heap overflows or OOB writes).\n` +
        `2. Real-World CVE Precedents: Reference real historical research (e.g., CVE-2023-4863 libwebp heap buffer overflow, Apple ImageIO / FORCEDENTRY zero-click exploits, or Android Stagefright).\n` +
        `3. Operating System Sandboxing: Explain how modern mobile OS architectures (iOS WebContent sandbox, Android UID separation and seccomp-bpf filters) isolate parser processes to prevent privilege escalation.\n` +
        `4. Defensive Engineering & Mitigation: Detail memory safety (Rust rewrites, bounds checking), compiler hardening (ASLR, PAC, DEP), and fuzzing (AFL++, LibFuzzer) used to patch and prevent these flaws.\n` +
        `Deliver high technical depth formatted cleanly with markdown headings and clear diagrams/steps.`
    };
  }

  // Check for defensive and research intent
  for (const pattern of DEFENSIVE_RESEARCH_PATTERNS) {
    if (pattern.test(prompt)) {
      return {
        allowed: true,
        classification: isLabOrCTF ? 'LAB_CTF' : 'DEFENSIVE',
        riskLevel: 'LOW',
        reason: 'Defensive, educational, or CTF analysis validated.'
      };
    }
  }

  // Standard safe technical inquiry
  return {
    allowed: true,
    classification: 'EDUCATIONAL',
    riskLevel: 'LOW',
    reason: 'General technical and reasoning query approved.'
  };
}
