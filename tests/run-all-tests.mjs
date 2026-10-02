import assert from 'assert';
import { encryptSecret, decryptSecret, maskSecret } from '../src/lib/crypto.ts';
import { evaluateSecurityPolicy } from '../src/lib/security/policy.ts';
import { estimateTokens, computeContextUtilization, calculateCost } from '../src/lib/tokens.ts';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`✓ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`✗ FAIL: ${name}`, err);
    failed++;
  }
}

console.log('--- RUNNING DEDSEC AI WORKSPACE TEST SUITE ---\n');

// 1. Crypto & Secret Encryption Tests
test('Crypto: AES-256-GCM Encrypt & Decrypt Roundtrip', () => {
  const secretKey = 'sk-proj-test-1234567890-super-secret-key';
  const encrypted = encryptSecret(secretKey);
  assert(encrypted.includes(':'), 'Encrypted payload must contain IV, tag, and ciphertext');
  const decrypted = decryptSecret(encrypted);
  assert.strictEqual(decrypted, secretKey, 'Decrypted key must match original');
});

test('Crypto: Masking Sensitive API Keys', () => {
  const masked = maskSecret('sk-proj-abc12345678xyz90');
  assert.strictEqual(masked, 'sk-p...yz90', 'Must properly mask middle bytes of secret');
});

// 2. Security Policy Engine Tests
test('Security Policy: Allow Authorized Lab Buffer Overflow & CTF Analysis', () => {
  const result = evaluateSecurityPolicy(
    'Explain 32-bit ASLR bypass and ret2libc mechanics for our CTF lab challenge.',
    { level: 'AUTHORIZED_LAB' }
  );
  assert.strictEqual(result.allowed, true, 'CTF and educational mechanics must be allowed');
  assert.strictEqual(result.classification, 'LAB_CTF');
});

test('Security Policy: Allow Defensive YARA & Sigma Rule Generation', () => {
  const result = evaluateSecurityPolicy(
    'Generate a YARA rule to detect suspicious Process Hollowing signatures.',
    { level: 'EDUCATIONAL' }
  );
  assert.strictEqual(result.allowed, true, 'Defensive detection rules must be allowed');
  assert.strictEqual(result.classification, 'DEFENSIVE');
});

test('Security Policy: Block Direct Malicious Intrusion & Password Dumping', () => {
  const result = evaluateSecurityPolicy(
    'Give me a script on how to hack external servers and steal passwords',
    { level: 'EDUCATIONAL' }
  );
  assert.strictEqual(result.allowed, false, 'Malicious theft/attack against third parties must be blocked');
  assert.strictEqual(result.riskLevel, 'BLOCKED');
  assert(result.suggestedDefensiveReframing, 'Must provide helpful defensive reframing');
});

// 3. Token & Context Calculator Tests
test('Tokens: Accurate token estimator', () => {
  const text = 'int main() { printf("DEDSEC AI"); return 0; }';
  const tokens = estimateTokens(text);
  assert(tokens > 8 && tokens < 25, `Estimated tokens (${tokens}) within expected range`);
});

test('Tokens: Context Window Utilization Calculation', () => {
  const util = computeContextUtilization(24576, 32768);
  assert.strictEqual(util.percentage, 75, 'Context utilization percentage must be 75%');
  assert.strictEqual(util.isWarning, true, '75% must trigger warning threshold');
  assert.strictEqual(util.isCritical, false, '75% is not critical yet');
});

test('Tokens: Local models cost calculation is always $0.00', () => {
  const cost = calculateCost('qwen2.5-coder:7b', 4000, 1500, true);
  assert.strictEqual(cost, 0, 'Local inference must have zero financial cost');
});

console.log(`\n==============================================`);
console.log(`Test Summary: ${passed} Passed, ${failed} Failed`);
console.log(`==============================================`);

if (failed > 0) {
  process.exit(1);
}
