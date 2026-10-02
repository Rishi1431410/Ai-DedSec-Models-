const fs = require('fs');
const path = require('path');

const SKILLS_DIR = path.join(__dirname, '..', 'skills');
const SKILLS_CACHE_FILE = path.join(__dirname, '..', 'data', 'skills_cache.json');

function inferCategory(name, desc) {
  const combined = (name + ' ' + desc).toLowerCase();
  if (combined.includes('sec') || combined.includes('hack') || combined.includes('pentest') || combined.includes('audit') || combined.includes('reverse') || combined.includes('exploit') || combined.includes('vulnerability')) return 'SECURITY';
  if (combined.includes('vision') || combined.includes('image') || combined.includes('ocr') || combined.includes('photo') || combined.includes('draw')) return 'VISION';
  if (combined.includes('agent') || combined.includes('llm') || combined.includes('prompt') || combined.includes('chat') || combined.includes('gpt') || combined.includes('claude')) return 'AI_AGENTS';
  if (combined.includes('aws') || combined.includes('azure') || combined.includes('docker') || combined.includes('k8s') || combined.includes('cloud') || combined.includes('deploy') || combined.includes('ci')) return 'CLOUD_DEVOPS';
  if (combined.includes('python') || combined.includes('react') || combined.includes('code') || combined.includes('ts') || combined.includes('js') || combined.includes('rust') || combined.includes('go') || combined.includes('api') || combined.includes('refactor') || combined.includes('debug')) return 'CODING';
  if (combined.includes('search') || combined.includes('research') || combined.includes('data') || combined.includes('intel') || combined.includes('analytics')) return 'INTELLIGENCE';
  return 'SYSTEM';
}

const items = [];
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
        const buffer = Buffer.alloc(1024);
        const fd = fs.openSync(skillFile, 'r');
        const bytesRead = fs.readSync(fd, buffer, 0, 1024, 0);
        fs.closeSync(fd);
        const headerText = buffer.toString('utf8', 0, bytesRead);
        const descMatch = headerText.match(/description:\s*([^\r\n]+)/i);
        if (descMatch) desc = descMatch[1].replace(/['"]/g, '').trim();
      } catch (e) {}
    }
    if (!desc) desc = 'Specialized AI agent capability: ' + skillName.replace(/-/g, ' ');
    const category = inferCategory(skillName, desc);
    items.push({
      id: skillName,
      name: skillName,
      category,
      description: desc,
      whatItDoes: 'Instructs the AI agent with specific domain rules, SOPs, and practices from ' + skillName + '.',
      whenToUse: 'Selected when the task requires specialized ' + skillName.replace(/-/g, ' ') + ' execution.',
      isDefault,
      isEnabled: isDefault
    });
  }
}

items.sort((a, b) => (a.isDefault === b.isDefault ? a.name.localeCompare(b.name) : a.isDefault ? -1 : 1));

const dir = path.dirname(SKILLS_CACHE_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(SKILLS_CACHE_FILE, JSON.stringify(items, null, 2), 'utf8');
console.log('Saved ' + items.length + ' skills to ' + SKILLS_CACHE_FILE);
