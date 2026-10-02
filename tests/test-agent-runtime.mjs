/**
 * DEDSEC AI Runtime: Comprehensive End-to-End Acceptance Tests
 *
 * Verifies:
 * 1. Task State Persistence & Progress Extraction
 * 2. Continuation Intent Resolution ("continue", "do next step", "fix that")
 * 3. Model Handoff Protocol (Gemini -> Qwen -> Codestral)
 * 4. Dynamic Skill Retrieval & Hybrid Compilation (1,905 skills -> compact bundle)
 * 5. Real Tool Execution & Artifact Generation (Filesystem, Terminal, Code Sandbox)
 * 6. Budget-Aware Context Compilation
 */

import assert from 'assert';
import path from 'path';
import { db } from '../src/lib/storage.ts';
import {
  getOrCreateTaskState,
  resolveTaskContinuation,
  extractTaskProgress,
  buildModelHandoffPackage,
  formatTaskStatePrompt
} from '../src/lib/runtime/task-state.ts';
import { retrieveRelevantSkills } from '../src/lib/skills/orchestrator.ts';
import { compileSkillsBundle } from '../src/lib/skills/compiler.ts';
import { toolRegistry } from '../src/lib/tools/registry.ts';
import { compileAgentContext } from '../src/lib/runtime/context-compiler.ts';

console.log('--- STARTING DEDSEC AI AGENT RUNTIME ACCEPTANCE TESTS ---\n');

let totalPassed = 0;
let totalFailed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`✓ PASS: ${name}`);
    totalPassed++;
  } catch (err) {
    console.error(`✗ FAIL: ${name}`);
    console.error(err);
    totalFailed++;
  }
}

async function runAsyncTest(name, fn) {
  try {
    await fn();
    console.log(`✓ PASS: ${name}`);
    totalPassed++;
  } catch (err) {
    console.error(`✗ FAIL: ${name}`);
    console.error(err);
    totalFailed++;
  }
}

async function main() {
  // ----------------------------------------------------
  // TEST 1: Task State Persistence & Progress Extraction
  // ----------------------------------------------------
  runTest('Task State: Initialization and Progress Checkpoint Extraction', () => {
    const testConvId = `conv-test-${Date.now()}`;
    const initialPrompt = 'Build a user authentication system with OAuth and JWT sessions.';

    // 1. Initialize TaskState
    let state = getOrCreateTaskState(testConvId, initialPrompt);
    assert.strictEqual(state.conversationId, testConvId);
    assert(state.objective.toLowerCase().includes('authentication') || state.objective.toLowerCase().includes('oauth'));

    // 2. Simulate assistant response completing steps and recording decisions
    const assistantResponse = `
I have laid out the architecture and implemented the initial pieces:
✓ Implemented User database schema in Prisma
✓ Configured Google OAuth client credentials
Decision: Store refresh tokens in HTTP-only secure cookies.
Constraint: Do not alter existing session expiration window of 7 days.

Next Step: Implement the OAuth callback endpoint at /api/auth/callback.
`;

    state = extractTaskProgress(assistantResponse, state);
    db.saveTaskState(state);

    // Verify progress extracted
    assert(state.completedWork.some((w) => w.includes('database schema') || w.includes('schema')));
    assert(state.completedWork.some((w) => w.includes('OAuth client')));
    assert(state.decisions.some((d) => d.decision.includes('HTTP-only secure cookies')));
    assert(state.constraints.some((c) => c.includes('7 days')));

    // Verify database persistence and retrieval
    const loaded = db.getTaskState(testConvId);
    assert(loaded !== undefined, 'TaskState must be stored in database');
    assert.strictEqual(loaded.conversationId, testConvId);
    assert.strictEqual(loaded.completedWork.length, state.completedWork.length);
  });

  // ----------------------------------------------------
  // TEST 2: Continuation Resolution ("continue", "do next step")
  // ----------------------------------------------------
  runTest('Continuation: Resolve vague "continue" against active task state', () => {
    const testConvId = `conv-cont-${Date.now()}`;
    let state = getOrCreateTaskState(testConvId, 'Build database migrations and API routes.');
    state.currentStep = {
      id: 'step-2',
      description: 'Implement user login endpoint with bcrypt hashing',
      status: 'pending'
    };
    state.completedWork = ['Generated PostgreSQL migration scripts'];
    state.pendingWork = ['Implement user login endpoint', 'Configure CORS headers'];

    // User says "continue"
    const cont1 = resolveTaskContinuation('continue', state);
    assert.strictEqual(cont1.isContinuation, true);
    assert(cont1.effectiveGoal.includes('login endpoint'));

    // User says "do the next part"
    const cont2 = resolveTaskContinuation('now do the next part please', state);
    assert.strictEqual(cont2.isContinuation, true);

    // User asks unrelated question
    const unrelated = resolveTaskContinuation('What is the capital of France?', state);
    assert.strictEqual(unrelated.isContinuation, false);
  });

  // ----------------------------------------------------
  // TEST 3: Model Handoff Protocol (Gemini -> Qwen -> Codestral)
  // ----------------------------------------------------
  runTest('Model Handoff: Seamless state transfer across different models', () => {
    const testConvId = `conv-handoff-${Date.now()}`;
    let state = getOrCreateTaskState(testConvId, 'Migrate express app to Fastify.');
    state.preferredModel = 'gemini-3.6-flash';
    state.completedWork = ['Replaced express app with Fastify instance', 'Updated route handlers'];
    state.decisions = [{ decision: 'Use fastify-plugin for modular architecture' }];
    state.activeSkills = ['typescript-architecture', 'node-networking'];
    state.activeTools = ['workspace_files', 'terminal_runner'];

    // Handoff to Qwen 3.8
    const handoff = buildModelHandoffPackage(state, 'gemini-3.6-flash', 'qwen-3.8-coder', 'User requested model switch');
    assert.strictEqual(handoff.fromModel, 'gemini-3.6-flash');
    assert.strictEqual(handoff.toModel, 'qwen-3.8-coder');
    assert.strictEqual(handoff.completedWork.length, 2);
    assert.strictEqual(handoff.decisions.length, 1);
    assert(handoff.activeSkills.includes('typescript-architecture'));

    // Compile into prompt text
    const prompt = formatTaskStatePrompt(state, handoff);
    assert(prompt.includes('MODEL HANDOFF NOTICE'));
    assert(prompt.includes('gemini-3.6-flash'));
    assert(prompt.includes('qwen-3.8-coder'));
    assert(prompt.includes('fastify-plugin'));
  });

  // ----------------------------------------------------
  // TEST 4: Dynamic Skill Retrieval & Hybrid Compilation (1,905 Skills)
  // ----------------------------------------------------
  runTest('Skill Engine: Hybrid search & compact bundle compilation', () => {
    const userPrompt = 'Fix a websocket reconnect bug in my Node + TypeScript server.';
    const testState = getOrCreateTaskState(`conv-skills-${Date.now()}`, userPrompt);

    const matches = retrieveRelevantSkills({
      prompt: userPrompt,
      taskState: testState,
      maxSkills: 4
    });

    assert(matches.length > 0, 'Must retrieve skills from 1,900+ catalog');
    assert(matches.length <= 4, 'Must bound candidate set to requested maximum');

    // Compile into compact runtime instruction bundle
    const bundle = compileSkillsBundle(matches);
    assert(bundle.includes('DEDSEC ACTIVE SKILL BUNDLE'));
    assert(bundle.length < 3500, 'Compiled bundle must be compact (under 3,500 chars / ~600 tokens)');
  });

  // ----------------------------------------------------
  // TEST 5: Central Tool Registry & Real Execution
  // ----------------------------------------------------
  await runAsyncTest('Tool Registry: Workspace Files inspection', async () => {
    // 1. Test exists on package.json
    const existsRes = await toolRegistry.execute('workspace_files', {
      action: 'exists',
      path: 'package.json'
    }, { conversationId: 'test-tool-1' });

    assert.strictEqual(existsRes.success, true);
    assert.strictEqual(existsRes.output.exists, true);

    // 2. Test read on package.json
    const readRes = await toolRegistry.execute('workspace_files', {
      action: 'read',
      path: 'package.json'
    }, { conversationId: 'test-tool-1' });

    assert.strictEqual(readRes.success, true);
    assert(typeof readRes.output === 'string');
    assert(readRes.output.includes('dedsec-ai-workspace'));
  });

  await runAsyncTest('Tool Registry: Terminal Runner with Safety Protection', async () => {
    // 1. Run safe command
    const safeRes = await toolRegistry.execute('terminal_runner', {
      command: 'node -v'
    }, { conversationId: 'test-tool-2' });

    assert.strictEqual(safeRes.success, true);
    assert(safeRes.output && String(safeRes.output).startsWith('v'));

    // 2. Run blocked destructive command
    const blockedRes = await toolRegistry.execute('terminal_runner', {
      command: 'rmdir /s /q C:\\Windows'
    }, { conversationId: 'test-tool-2' });

    assert.strictEqual(blockedRes.success, false);
    assert(blockedRes.summary.includes('blocked'));
  });

  await runAsyncTest('Tool Registry: Code Sandbox Runner (Python)', async () => {
    const pyCode = `
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

print("FIB_10:", fib(10))
`;
    const sandRes = await toolRegistry.execute('code_sandbox', {
      language: 'python',
      code: pyCode
    }, { conversationId: 'test-tool-3' });

    assert.strictEqual(sandRes.success, true);
    assert(String(sandRes.output).includes('FIB_10: 55'));
  });

  // ----------------------------------------------------
  // TEST 6: Budget-Aware Context Compiler
  // ----------------------------------------------------
  runTest('Context Compiler: Budget-aware assembly within token ceiling', () => {
    const mockModel = {
      id: 'test-qwen-coder',
      providerId: 'prov-ollama',
      name: 'qwen2.5-coder:7b',
      displayName: 'Qwen 2.5 Coder 7B',
      isLocal: true,
      contextLength: 8192
    };

    const taskState = getOrCreateTaskState('conv-ctx-1', 'Build GraphQL API');
    taskState.completedWork = ['Defined User GraphQL schema', 'Configured Apollo server'];
    taskState.decisions = [{ decision: 'Use schema-first approach' }];

    const compiled = compileAgentContext({
      targetModel: mockModel,
      conversationId: 'conv-ctx-1',
      rawMessages: [
        { role: 'user', content: 'Set up resolvers for query and mutations' }
      ],
      taskState,
      skillBundlePrompt: 'Rule 1: Always check nullable fields.',
      skillsCount: 1
    });

    assert(compiled.systemPrompt.includes('DEDSEC AI'));
    assert(compiled.systemPrompt.includes('DEDSEC CANONICAL TASK STATE'));
    assert(compiled.systemPrompt.includes('GraphQL'));
    assert.strictEqual(compiled.messages.length, 1);
    assert(compiled.contextManifest.totalEstimatedTokens < mockModel.contextLength);
  });

  console.log('\n==============================================');
  console.log(`Agent Runtime Test Summary: ${totalPassed} Passed, ${totalFailed} Failed`);
  console.log('==============================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
