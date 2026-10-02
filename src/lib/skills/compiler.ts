/**
 * DEDSEC AI Runtime: Skill Compiler
 *
 * Compiles retrieved skills into a compact, high-impact instruction bundle.
 * Prevents token explosion by synthesizing the core operational rules, SOPs,
 * and methodologies of the top active skills.
 */

import fs from 'fs';
import path from 'path';
import { SkillMatch } from './orchestrator';

const SKILLS_DIR = path.join(process.cwd(), 'skills');

/**
 * Extracts the concise instruction / methodology section from a skill's SKILL.md file.
 */
function extractSkillRules(skillId: string, fallbackDescription: string): string {
  const skillFile = path.join(SKILLS_DIR, skillId, 'SKILL.md');
  if (!fs.existsSync(skillFile)) {
    return fallbackDescription;
  }

  try {
    // Read up to 2KB to capture frontmatter and instructions
    const raw = fs.readFileSync(skillFile, 'utf8');
    
    // Look for Instructions or Use This Skill When sections
    const instructionMatch = raw.match(/## Instructions\s*([\s\S]*?)(?=##|\n---|$)/i);
    if (instructionMatch && instructionMatch[1]) {
      const cleaned = instructionMatch[1]
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && (l.startsWith('-') || l.startsWith('*') || /^\d+\./.test(l)))
        .slice(0, 4)
        .join(' ');
      if (cleaned) return cleaned;
    }

    const purposeMatch = raw.match(/## Purpose\s*([\s\S]*?)(?=##|\n---|$)/i);
    if (purposeMatch && purposeMatch[1]) {
      return purposeMatch[1].trim().slice(0, 200);
    }
  } catch {
    // fallback
  }

  return fallbackDescription;
}

/**
 * Compiles a list of matched skills into a compact prompt injection block.
 */
export function compileSkillsBundle(skillMatches: SkillMatch[], maxTokens: number = 600): string {
  if (skillMatches.length === 0) return '';

  const lines: string[] = [
    `=== DEDSEC ACTIVE SKILL BUNDLE ===`,
    `The following domain expertise skills have been retrieved and loaded for this task:`
  ];

  for (let i = 0; i < skillMatches.length; i++) {
    const match = skillMatches[i];
    const rules = extractSkillRules(match.skill.id, match.skill.description);

    lines.push(
      `${i + 1}. [${match.skill.name}] (${match.skill.category})`,
      `   • Rationale: ${match.matchReasons.join(', ') || 'Task domain match'}`,
      `   • Key Methodology: ${rules}`
    );
  }

  lines.push(
    `Operational Rule: Follow the specialized methodologies defined in these skills while fulfilling the user's objective.`,
    `==================================`
  );

  return lines.join('\n');
}
