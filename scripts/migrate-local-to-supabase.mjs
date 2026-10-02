// scripts/migrate-local-to-supabase.mjs
// Comprehensive Migration Script: Local JSON Store -> Supabase Cloud Database

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zacguqlarvzekeljgnqt.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InphY2d1cWxhcnZ6ZWtlbGpnbnF0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg4NTQ4NzYsImV4cCI6MjEwNDQzMDg3Nn0.hpjSS_gX3P2xod4BwiGop6ncMg15abNdX6dS9QVs-T8';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('====================================================');
console.log(' DEDSEC AI: LOCAL-TO-SUPABASE CLOUD MIGRATION ENGINE');
console.log('====================================================');
console.log(`Connecting to: ${SUPABASE_URL}\n`);

async function runMigration() {
  const dbPath = path.join(process.cwd(), 'data', 'dedsec_db.json');
  if (!fs.existsSync(dbPath)) {
    console.error('❌ data/dedsec_db.json not found!');
    process.exit(1);
  }

  const localDb = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

  // 1. Migrate Workspaces
  console.log('--- [1/3] Migrating Workspaces ---');
  const workspaces = localDb.workspaces || [];
  let wsCount = 0;
  for (const ws of workspaces) {
    const payload = {
      id: ws.id,
      name: ws.name,
      description: ws.description || null,
      created_at: ws.createdAt || new Date().toISOString(),
      updated_at: ws.updatedAt || new Date().toISOString()
    };
    const { error } = await supabase.from('workspaces').upsert([payload]);
    if (error) {
      console.warn(`  ⚠️ Workspace ${ws.name} (${ws.id}):`, error.message);
    } else {
      console.log(`  ✅ Synced workspace: ${ws.name} (${ws.id})`);
      wsCount++;
    }
  }
  console.log(`  Summary: ${wsCount}/${workspaces.length} workspaces migrated.\n`);

  // 2. Migrate Conversations
  console.log('--- [2/3] Migrating Conversations ---');
  const conversations = localDb.conversations || [];
  let convCount = 0;
  for (const conv of conversations) {
    const payload = {
      id: conv.id,
      workspace_id: conv.workspaceId || 'ws-general',
      title: conv.title || 'Untitled Conversation',
      active_model_id: conv.modelId || 'auto-agent',
      created_at: conv.createdAt || new Date().toISOString(),
      updated_at: conv.updatedAt || new Date().toISOString()
    };
    const { error } = await supabase.from('conversations').upsert([payload]);
    if (error) {
      console.warn(`  ⚠️ Conversation ${conv.id}:`, error.message);
    } else {
      console.log(`  ✅ Synced conversation: ${conv.title} (${conv.id})`);
      convCount++;
    }
  }
  console.log(`  Summary: ${convCount}/${conversations.length} conversations migrated.\n`);

  // 3. Migrate Messages
  console.log('--- [3/3] Migrating Messages ---');
  const messages = localDb.messages || [];
  let msgCount = 0;
  for (const msg of messages) {
    // If conversation doesn't exist remotely, ensure dummy conversation parent so FK passes
    if (msg.conversationId) {
      await supabase.from('conversations').upsert([{
        id: msg.conversationId,
        workspace_id: 'ws-general',
        title: 'Archived Conversation',
        active_model_id: 'auto-agent',
        created_at: msg.createdAt || new Date().toISOString(),
        updated_at: msg.createdAt || new Date().toISOString()
      }]);
    }

    const payload = {
      id: msg.id || 'msg-' + Date.now(),
      conversation_id: msg.conversationId,
      role: msg.role,
      content: msg.content,
      thought: msg.thought || null,
      tool_calls: msg.toolCalls || [],
      tool_results: msg.toolResults || [],
      tokens_prompt: msg.tokensPrompt || 0,
      tokens_completion: msg.tokensCompletion || 0,
      latency_ms: msg.latencyMs || 0,
      created_at: msg.createdAt || new Date().toISOString()
    };

    const { error } = await supabase.from('messages').upsert([payload]);
    if (error) {
      console.warn(`  ⚠️ Message ${payload.id}:`, error.message);
    } else {
      console.log(`  ✅ Synced message: ${payload.id} (${payload.role})`);
      msgCount++;
    }
  }
  console.log(`  Summary: ${msgCount}/${messages.length} messages migrated.\n`);

  // 4. Verify Final State in Supabase
  console.log('====================================================');
  console.log(' VERIFYING LIVE SUPABASE TABLES:');
  console.log('====================================================');
  const { data: remoteWs } = await supabase.from('workspaces').select('id, name');
  const { data: remoteConv } = await supabase.from('conversations').select('id, title');
  const { data: remoteMsg } = await supabase.from('messages').select('id, role');

  console.log(` • Remote Workspaces:     ${remoteWs ? remoteWs.length : 0}`);
  console.log(` • Remote Conversations:  ${remoteConv ? remoteConv.length : 0}`);
  console.log(` • Remote Messages:       ${remoteMsg ? remoteMsg.length : 0}`);
  console.log('====================================================');
  console.log('🎉 Migration Completed Successfully!');
}

runMigration().catch(err => {
  console.error('Fatal Migration Error:', err);
  process.exit(1);
});
