import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export interface SkillItem {
  id: string;
  name: string;
  category: 'CODING' | 'SECURITY' | 'INTELLIGENCE' | 'VISION' | 'SYSTEM' | 'AI_AGENTS' | 'CLOUD_DEVOPS';
  description: string;
  whatItDoes: string;
  whenToUse: string;
  isDefault: boolean;
  isEnabled: boolean;
  content?: string;
}

const SKILLS_DIR = path.join(process.cwd(), 'skills');
const SKILLS_CONFIG_FILE = path.join(process.cwd(), 'data', 'skills_config.json');

// In-memory cache of scanned skills
let cachedSkills: SkillItem[] | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 minute cache

function inferCategory(name: string, desc: string): SkillItem['category'] {
  const combined = `${name} ${desc}`.toLowerCase();
  if (combined.includes('sec') || combined.includes('hack') || combined.includes('pentest') || combined.includes('audit') || combined.includes('reverse') || combined.includes('exploit') || combined.includes('vulnerability')) {
    return 'SECURITY';
  }
  if (combined.includes('vision') || combined.includes('image') || combined.includes('ocr') || combined.includes('photo') || combined.includes('draw')) {
    return 'VISION';
  }
  if (combined.includes('agent') || combined.includes('llm') || combined.includes('prompt') || combined.includes('chat') || combined.includes('gpt') || combined.includes('claude')) {
    return 'AI_AGENTS';
  }
  if (combined.includes('aws') || combined.includes('azure') || combined.includes('docker') || combined.includes('k8s') || combined.includes('cloud') || combined.includes('deploy') || combined.includes('ci')) {
    return 'CLOUD_DEVOPS';
  }
  if (combined.includes('python') || combined.includes('react') || combined.includes('code') || combined.includes('ts') || combined.includes('js') || combined.includes('rust') || combined.includes('go') || combined.includes('api') || combined.includes('refactor') || combined.includes('debug')) {
    return 'CODING';
  }
  if (combined.includes('search') || combined.includes('research') || combined.includes('data') || combined.includes('intel') || combined.includes('analytics')) {
    return 'INTELLIGENCE';
  }
  return 'SYSTEM';
}

const SKILLS_CACHE_FILE = path.join(process.cwd(), 'data', 'skills_cache.json');

function scanAllSkills(force = false): SkillItem[] {
  const enabledMap = loadEnabledMap();

  // 1. In-memory cache hit
  if (!force && cachedSkills && cachedSkills.length > 0) {
    return cachedSkills.map(s => ({
      ...s,
      isEnabled: enabledMap[s.id] !== undefined ? enabledMap[s.id] : s.isDefault
    }));
  }

  // 2. Disk cache hit (instant <5ms)
  if (!force && fs.existsSync(SKILLS_CACHE_FILE)) {
    try {
      const raw = fs.readFileSync(SKILLS_CACHE_FILE, 'utf8');
      const items: SkillItem[] = JSON.parse(raw);
      if (Array.isArray(items) && items.length > 0) {
        cachedSkills = items;
        return items.map(s => ({
          ...s,
          isEnabled: enabledMap[s.id] !== undefined ? enabledMap[s.id] : s.isDefault
        }));
      }
    } catch {
      // fallback to full scan
    }
  }

  const items: SkillItem[] = [];

  if (fs.existsSync(SKILLS_DIR)) {
    const entries = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillName = entry.name;
      const skillFile = path.join(SKILLS_DIR, skillName, 'SKILL.md');

      let desc = '';
      const isDefault = ['python-pro', 'cyber-audit', 'systematic-debugging', 'architect-review', 'web-search-research'].includes(skillName);

      if (fs.existsSync(skillFile)) {
        try {
          // Read first 1024 bytes for fast frontmatter reading
          const buffer = Buffer.alloc(1024);
          const fd = fs.openSync(skillFile, 'r');
          const bytesRead = fs.readSync(fd, buffer, 0, 1024, 0);
          fs.closeSync(fd);
          const headerText = buffer.toString('utf8', 0, bytesRead);

          const descMatch = headerText.match(/description:\s*([^\r\n]+)/i);
          if (descMatch) {
            desc = descMatch[1].replace(/['"]/g, '').trim();
          }
        } catch {
          // fallback
        }
      }

      if (!desc) {
        desc = `Specialized AI agent capability: ${skillName.replace(/-/g, ' ')}`;
      }

      const category = inferCategory(skillName, desc);
      const isEnabled = enabledMap[skillName] !== undefined ? enabledMap[skillName] : isDefault;

      items.push({
        id: skillName,
        name: skillName,
        category,
        description: desc,
        whatItDoes: `Instructs the AI agent with specific domain rules, SOPs, and practices from ${skillName}.`,
        whenToUse: `Selected when the task requires specialized ${skillName.replace(/-/g, ' ')} execution.`,
        isDefault,
        isEnabled
      });
    }
  }

  // Sort: default & enabled first, then alphabetically
  items.sort((a, b) => {
    if (a.isEnabled && !b.isEnabled) return -1;
    if (!a.isEnabled && b.isEnabled) return 1;
    return a.name.localeCompare(b.name);
  });

  cachedSkills = items;

  // Persist to disk cache
  try {
    const dir = path.dirname(SKILLS_CACHE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SKILLS_CACHE_FILE, JSON.stringify(items, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write skills cache:', e);
  }

  return items;
}

function loadEnabledMap(): Record<string, boolean> {
  try {
    if (fs.existsSync(SKILLS_CONFIG_FILE)) {
      const raw = fs.readFileSync(SKILLS_CONFIG_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch {
    // ignore
  }
  return {
    'python-pro': true,
    'cyber-audit': true,
    'systematic-debugging': true,
    'architect-review': true
  };
}

function saveEnabledMap(map: Record<string, boolean>) {
  try {
    const dir = path.dirname(SKILLS_CONFIG_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SKILLS_CONFIG_FILE, JSON.stringify(map, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save skills config:', err);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.toLowerCase() || '';
  const category = searchParams.get('category') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '50', 10);
  const skillId = searchParams.get('id');

  const all = scanAllSkills();

  // If specific skill detail requested
  if (skillId) {
    const found = all.find((s) => s.id === skillId);
    if (!found) {
      return NextResponse.json({ error: 'Skill not found' }, { status: 404 });
    }
    // Read full markdown content if requested
    const skillFile = path.join(SKILLS_DIR, skillId, 'SKILL.md');
    let content = '';
    if (fs.existsSync(skillFile)) {
      content = fs.readFileSync(skillFile, 'utf8');
    }
    return NextResponse.json({ skill: { ...found, content } });
  }

  // Filter
  let filtered = all;
  if (category !== 'ALL') {
    filtered = filtered.filter((s) => s.category === category);
  }
  if (q) {
    filtered = filtered.filter(
      (s) => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }

  const total = filtered.length;
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  return NextResponse.json({
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    skills: paginated,
    categories: ['ALL', 'CODING', 'SECURITY', 'AI_AGENTS', 'CLOUD_DEVOPS', 'INTELLIGENCE', 'VISION', 'SYSTEM']
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, skillId, isEnabled, name, description, content } = body;

    // 1. Create a new skill
    if (action === 'create') {
      if (!name) {
        return NextResponse.json({ error: 'Skill name is required' }, { status: 400 });
      }
      const slug = name.toLowerCase().trim().replace(/[^a-z0-9_-]/g, '-');
      const targetDir = path.join(SKILLS_DIR, slug);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const mdContent = `---
name: ${slug}
description: ${description || name}
source: user-created
date_added: '${new Date().toISOString().split('T')[0]}'
---

# ${name}

${description || ''}

## Instructions
${content || 'Execute tasks following the specialized rules and best practices for this skill.'}
`;

      fs.writeFileSync(path.join(targetDir, 'SKILL.md'), mdContent, 'utf8');

      // Invalidate cache
      cachedSkills = null;
      return NextResponse.json({ success: true, message: `Skill '${slug}' created successfully`, skillId: slug });
    }

    // 2. Toggle skill enabled
    if (skillId !== undefined && isEnabled !== undefined) {
      const map = loadEnabledMap();
      map[skillId] = isEnabled;
      saveEnabledMap(map);

      // Invalidate cache
      cachedSkills = null;
      return NextResponse.json({ success: true, skillId, isEnabled });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update skills';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
