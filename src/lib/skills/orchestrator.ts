/**
 * DEDSEC AI Runtime: Dynamic Skill Orchestrator
 *
 * Implements hybrid skill retrieval across 1,900+ skills:
 * - Domain detection & intent classification
 * - Keyword & token affinity matching
 * - Reranking and dependency resolution
 * - Selects top 3-7 relevant skills rather than context-exploding dumps
 */

import fs from 'fs';
import path from 'path';
import { TaskState } from '../types';

export interface SkillMetadata {
  id: string;
  name: string;
  category: 'CODING' | 'SECURITY' | 'INTELLIGENCE' | 'VISION' | 'SYSTEM' | 'AI_AGENTS' | 'CLOUD_DEVOPS';
  description: string;
  whatItDoes?: string;
  whenToUse?: string;
  isDefault?: boolean;
  priority?: number;
}

export interface SkillMatch {
  skill: SkillMetadata;
  relevanceScore: number;
  matchReasons: string[];
  role: 'primary' | 'supporting';
}

const CACHE_FILE = path.join(process.cwd(), 'data', 'skills_cache.json');
let loadedSkills: SkillMetadata[] = [];

function getSkillCatalog(): SkillMetadata[] {
  if (loadedSkills.length > 0) return loadedSkills;
  if (fs.existsSync(CACHE_FILE)) {
    try {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8');
      loadedSkills = JSON.parse(raw);
      return loadedSkills;
    } catch {
      // fallback
    }
  }
  return [];
}

/**
 * Tokenizes text into normalized word stems for high-speed indexing
 */
function extractQueryTerms(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['and', 'the', 'for', 'with', 'from', 'this', 'that', 'have', 'what', 'give'].includes(w));
}

/**
 * High-speed hybrid skill retrieval
 */
export function retrieveRelevantSkills(params: {
  prompt: string;
  taskType?: string;
  taskState?: TaskState;
  maxSkills?: number;
  explicitSkillIds?: string[];
}): SkillMatch[] {
  const { prompt, taskState, maxSkills = 5, explicitSkillIds = [] } = params;
  const catalog = getSkillCatalog();
  if (catalog.length === 0) return [];

  const combinedText = `${prompt} ${taskState?.objective || ''} ${taskState?.currentStep?.description || ''}`;
  const terms = extractQueryTerms(combinedText);
  const explicitSet = new Set(explicitSkillIds);

  const scoredMatches: SkillMatch[] = [];

  for (const skill of catalog) {
    let score = 0;
    const reasons: string[] = [];

    // Explicit user selection in UI gets highest boost
    if (explicitSet.has(skill.id)) {
      score += 100;
      reasons.push('User selected');
    }

    const skillIdLower = skill.id.toLowerCase();
    const skillNameLower = (skill.name || '').toLowerCase();
    const skillDescLower = (skill.description || '').toLowerCase();
    const skillDoesLower = (skill.whatItDoes || '').toLowerCase();
    const skillWhenLower = (skill.whenToUse || '').toLowerCase();
    const allSkillContent = `${skillIdLower} ${skillNameLower} ${skillDescLower} ${skillDoesLower} ${skillWhenLower}`;

    // Check term matches in skill ID and Name (high precision)
    for (const term of terms) {
      if (skillIdLower === term || skillNameLower === term) {
        score += 50;
        reasons.push(`Exact match: ${term}`);
      } else if (skillIdLower.includes(term) || skillNameLower.includes(term)) {
        score += 25;
        reasons.push(`Name contains: ${term}`);
      }

      // Check term matches in description & execution SOP
      if (allSkillContent.includes(` ${term} `) || allSkillContent.includes(term)) {
        score += 12;
      }
    }

    // Task domain affinity boosts
    if (/gguf|llamafile|local\s*model|offline|telemetry|binary|cosmopolitan|ape\b|runtime/i.test(combinedText) && /system|local|runtime|os|binary/i.test(allSkillContent)) {
      score += 45;
      reasons.push('Local runtime & architecture affinity');
    }
    if (/python|py\b/i.test(combinedText) && allSkillContent.includes('python')) {
      score += 35;
      reasons.push('Python language affinity');
    }
    if (/auth|login|oauth|jwt|session/i.test(combinedText) && /auth|security|session/i.test(allSkillContent)) {
      score += 40;
      reasons.push('Authentication domain affinity');
    }
    if (/next|react|component|frontend|ui/i.test(combinedText) && /next|react|frontend|ui/i.test(allSkillContent)) {
      score += 35;
      reasons.push('Next.js/React frontend affinity');
    }
    if (/bug|error|failing|debug|fix/i.test(combinedText) && /debug|troubleshoot|fix/i.test(allSkillContent)) {
      score += 35;
      reasons.push('Systematic debugging affinity');
    }
    if (/exploit|buffer overflow|assembly|ctf|yara|malware|pentest/i.test(combinedText) && /sec|exploit|yara|audit/i.test(allSkillContent)) {
      score += 45;
      reasons.push('Cybersecurity lab affinity');
    }
    if (/agent|autonomous|orchestrat|multi-step|loop/i.test(combinedText) && /agent|orchestrat|workflow/i.test(allSkillContent)) {
      score += 40;
      reasons.push('Autonomous Agent affinity');
    }

    if (score > 15) {
      scoredMatches.push({
        skill,
        relevanceScore: score,
        matchReasons: reasons.slice(0, 3),
        role: score >= 50 ? 'primary' : 'supporting'
      });
    }
  }

  // Fallback: If no high-scoring matches, pick sensible default architectural/system skills
  if (scoredMatches.length === 0 && catalog.length > 0) {
    const isCode = /code|script|function|program|class|syntax/i.test(combinedText);
    const isSec = /security|hack|exploit|protect|auth/i.test(combinedText);
    const targetCategory = isSec ? 'SECURITY' : isCode ? 'CODING' : 'SYSTEM';

    const fallbackSkills = catalog.filter((s) => s.category === targetCategory || s.isDefault).slice(0, 2);
    for (const fb of fallbackSkills) {
      scoredMatches.push({
        skill: fb,
        relevanceScore: 20,
        matchReasons: ['Domain baseline strategy'],
        role: 'supporting'
      });
    }
  }

  // Sort descending by relevance score
  scoredMatches.sort((a, b) => b.relevanceScore - a.relevanceScore);

  // Return top N unique skills
  return scoredMatches.slice(0, maxSkills);
}
