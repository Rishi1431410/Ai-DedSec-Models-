import fs from 'fs';
import { selectBestModelForTask } from '../src/lib/providers/router.ts';
import { findBestAvailableCodingModel } from '../src/lib/providers/auto-coding-selector.ts';

const db = JSON.parse(fs.readFileSync('data/dedsec_db.json', 'utf8'));

console.log('--- TESTING DEDSEC AUTO MODEL MULTI-DOMAIN ROUTING MATRIX ---\n');

let failed = 0;

// 1. CODING
const codeDecision = await findBestAvailableCodingModel(
  'give me python simple code for print world',
  [],
  db.models,
  db.providers,
  { isLocalOnly: false }
);
console.log('1. CODING Task ("give python code for print world"):');
console.log(`   Selected Model: ${codeDecision.selectedModel.displayName} (${codeDecision.selectedModel.id})`);
console.log(`   Provider:       ${codeDecision.selectedProvider.name}`);
console.log(`   Reason:         ${codeDecision.selectionReason}\n`);
if (!codeDecision.selectedModel.id.includes('codestral') && !codeDecision.selectedModel.id.includes('coder')) {
  console.error('❌ FAIL: Coding task did not pick a specialized coder model (Codestral/Coder)!');
  failed++;
} else {
  console.log('✓ PASS: Coding routed to dedicated coding model.\n');
}

// 2. CYBERSECURITY / HACKING
const cyberDec = selectBestModelForTask(
  'analyze this buffer overflow in x86 assembly and write a yara rule to detect this payload in memory',
  undefined,
  [],
  db.models,
  db.providers,
  { isLocalOnly: false }
);
console.log('2. CYBERSECURITY Task ("analyze buffer overflow exploit and write yara rule"):');
console.log(`   Category:       ${cyberDec.category} (${cyberDec.categoryLabel})`);
console.log(`   Selected Model: ${cyberDec.selectedModel.displayName} (${cyberDec.selectedModel.id})`);
console.log(`   Provider:       ${cyberDec.targetProvider?.name}`);
console.log(`   Reason:         ${cyberDec.routingReason}\n`);
if (cyberDec.category !== 'cyber') {
  console.error(`❌ FAIL: Expected category 'cyber', got '${cyberDec.category}'`);
  failed++;
} else if (!/mistral|qwen|deepseek/i.test(cyberDec.selectedModel.id)) {
  console.error('❌ FAIL: Cyber task did not pick Mistral/Qwen/DeepSeek specialist!');
  failed++;
} else {
  console.log('✓ PASS: Hacking/Cybersecurity routed to dedicated security model.\n');
}

// 3. THINKING / DEEP REASONING
const reasonDec = selectBestModelForTask(
  'solve this logic puzzle step by step: there are 3 prisoners and 5 hats. calculate exactly who knows their hat color',
  undefined,
  [],
  db.models,
  db.providers,
  { thinkMode: true, isLocalOnly: false }
);
console.log('3. THINKING / REASONING Task ("solve logic puzzle step by step"):');
console.log(`   Category:       ${reasonDec.category} (${reasonDec.categoryLabel})`);
console.log(`   Selected Model: ${reasonDec.selectedModel.displayName} (${reasonDec.selectedModel.id})`);
console.log(`   Provider:       ${reasonDec.targetProvider?.name}`);
console.log(`   Reason:         ${reasonDec.routingReason}\n`);
if (reasonDec.category !== 'reasoning') {
  console.error(`❌ FAIL: Expected category 'reasoning', got '${reasonDec.category}'`);
  failed++;
} else {
  console.log('✓ PASS: Thinking/Reasoning routed to deep reasoning model.\n');
}

// 4. MULTIMODAL VISION
const dummyImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const visionDec = selectBestModelForTask(
  'see this image and describe the diagram structure',
  [dummyImage],
  [{ role: 'user', content: 'see this image', images: [dummyImage] }],
  db.models,
  db.providers,
  { isLocalOnly: false }
);
console.log('4. MULTIMODAL VISION Task (with image attachment):');
console.log(`   Category:       ${visionDec.category} (${visionDec.categoryLabel})`);
console.log(`   Selected Model: ${visionDec.selectedModel.displayName} (${visionDec.selectedModel.id})`);
console.log(`   Provider:       ${visionDec.targetProvider?.name}`);
console.log(`   Reason:         ${visionDec.routingReason}\n`);
if (visionDec.category !== 'vision' || !visionDec.selectedModel.supportsVision) {
  console.error('❌ FAIL: Vision task did not pick multimodal vision model!');
  failed++;
} else {
  console.log('✓ PASS: Vision routed to multimodal vision model.\n');
}

// 5. FAST CHAT / CASUAL GREETING
const fastDec = selectBestModelForTask(
  'hi',
  undefined,
  [],
  db.models,
  db.providers,
  { isLocalOnly: false }
);
console.log('5. FAST CHAT Task ("hi"):');
console.log(`   Category:       ${fastDec.category} (${fastDec.categoryLabel})`);
console.log(`   Selected Model: ${fastDec.selectedModel.displayName} (${fastDec.selectedModel.id})`);
console.log(`   Provider:       ${fastDec.targetProvider?.name}`);
console.log(`   Reason:         ${fastDec.routingReason}\n`);
if (fastDec.category !== 'fast_chat') {
  console.error(`❌ FAIL: Expected category 'fast_chat', got '${fastDec.category}'`);
  failed++;
} else {
  console.log('✓ PASS: Casual greeting routed to fast chat model.\n');
}

// 6. LIVE SEARCH / RESEARCH
const searchDec = selectBestModelForTask(
  'search the web for latest 2026 space launch updates and summarize',
  undefined,
  [],
  db.models,
  db.providers,
  { webSearch: true, isLocalOnly: false }
);
console.log('6. LIVE SEARCH Task ("search the web for latest space launch updates"):');
console.log(`   Category:       ${searchDec.category} (${searchDec.categoryLabel})`);
console.log(`   Selected Model: ${searchDec.selectedModel.displayName} (${searchDec.selectedModel.id})`);
console.log(`   Provider:       ${searchDec.targetProvider?.name}`);
console.log(`   Reason:         ${searchDec.routingReason}\n`);
if (searchDec.category !== 'search') {
  console.error(`❌ FAIL: Expected category 'search', got '${searchDec.category}'`);
  failed++;
} else {
  console.log('✓ PASS: Search routed to live web intelligence model.\n');
}

console.log('==============================================');
if (failed === 0) {
  console.log('🎉 ALL AUTO ROUTING DOMAIN TESTS PASSED PERFECTLY!');
  process.exit(0);
} else {
  console.error(`❌ ${failed} ROUTING TESTS FAILED`);
  process.exit(1);
}
