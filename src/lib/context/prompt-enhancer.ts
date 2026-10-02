/**
 * DEDSEC Prompt Enhancer Engine
 * Inspired by Prompt Cowboy (promptcowboy.ai)
 * 
 * Transforms "Lazy / Raw Prompts" into world-class, production-ready,
 * executable prompts optimized for AI models (ChatGPT, Claude, Gemini, Dedsec AI).
 */

export type PromptCowboyType =
  | 'auto'
  | 'standard'
  | 'code'
  | 'research'
  | 'writing'
  | 'planning'
  | 'agent'
  | 'image'
  | 'video'
  | 'automation';

// Backward compatibility alias for other system modules
export type PromptTaskType =
  | 'coding'
  | 'code'
  | 'image'
  | 'data_analysis'
  | 'creative_writing'
  | 'research'
  | 'agent_workflow'
  | 'standard'
  | 'writing'
  | 'planning'
  | 'agent'
  | 'video'
  | 'automation';

export interface PromptTypeDefinition {
  id: PromptCowboyType;
  label: string;
  description: string;
  icon: string;
}

export const PROMPT_TYPES: PromptTypeDefinition[] = [
  { id: 'auto', label: 'Auto 🔀', description: 'Intelligently detect intent and adapt', icon: 'Sparkles' },
  { id: 'standard', label: 'Standard', description: 'Catch-all for any task', icon: 'Zap' },
  { id: 'code', label: 'Code', description: 'Development, UI design, refactoring', icon: 'Code' },
  { id: 'research', label: 'Research', description: 'Analyze, investigate, summarize', icon: 'Search' },
  { id: 'writing', label: 'Writing', description: 'Blogs, emails, articles & more', icon: 'PenTool' },
  { id: 'planning', label: 'Planning', description: 'Explore, strategize, figure it out', icon: 'Calendar' },
  { id: 'agent', label: 'Agent', description: 'Custom GPT, persona, assistant', icon: 'Bot' },
  { id: 'image', label: 'Image', description: 'Pictures, graphics, visuals', icon: 'Image' },
  { id: 'video', label: 'Video', description: 'Clips, animations, scenes', icon: 'Video' },
  { id: 'automation', label: 'Automation', description: 'Zapier, N8N, Make workflows', icon: 'Cpu' },
];

/**
 * Automatically detects the best Prompt Cowboy task type based on the raw prompt content.
 */
export function detectPromptType(rawPrompt: string): PromptCowboyType {
  const p = rawPrompt.toLowerCase().trim();

  // 1. Code & UI Design
  if (
    /(code|function|api|endpoint|react|nextjs|python|typescript|javascript|bug|fix|refactor|database|sql|component|ui|css|tailwind|html|docker|class|struct|rust|c\+\+|backend|frontend|dashboard|app|web app|game|build|create an app|create a website)/i.test(p) ||
    p.includes('```') || (p.includes('{') && p.includes('}'))
  ) {
    return 'code';
  }

  // 2. Image Generation
  if (
    /(image|picture|photo|illustration|drawing|portrait|wallpaper|3d render|photorealistic|render|art style|anime|dslr|aspect ratio|lighting|cinematic)/i.test(p) ||
    p.startsWith('a photo of') || p.startsWith('portrait of')
  ) {
    return 'image';
  }

  // 3. Video Generation
  if (/(video|clip|animation|cinematic video|scene|sora|runway|camera movement|drone shot|slow motion|timelapse)/i.test(p)) {
    return 'video';
  }

  // 4. Automation & Workflows
  if (/(automation|zapier|n8n|make\.com|webhook|cron job|pipeline|trigger|workflow automate|sync data)/i.test(p)) {
    return 'automation';
  }

  // 5. Agent & Persona
  if (/(agent|custom gpt|persona|assistant|autonomous agent|subagent|bot personality|system prompt)/i.test(p)) {
    return 'agent';
  }

  // 6. Research & Investigation
  if (/(research|investigate|study|paper|compare|literature|evidence|hypothesis|fact check|analyze data|metrics|analysis)/i.test(p)) {
    return 'research';
  }

  // 7. Planning & Strategy
  if (/(plan|strategy|roadmap|milestones|timeline|business plan|launch strategy|schedule|prioritize|okr)/i.test(p)) {
    return 'planning';
  }

  // 8. Writing & Copywriting
  if (/(write|article|blog|email|newsletter|copy|headline|story|pitch|marketing|essay|script)/i.test(p)) {
    return 'writing';
  }

  return 'standard';
}

/**
 * Generates a clean, professional title for the prompt based on its content and type.
 */
export function generatePromptTitle(prompt: string, type: PromptCowboyType = 'auto'): string {
  const p = prompt.trim();
  
  // Try to extract an active intent
  if (/crypto.*portfolio|portfolio.*tracker/i.test(p)) return 'Real-Time Crypto Portfolio Tracker';
  if (/prompt.*enhanc|enhance.*prompt/i.test(p)) return 'Perfect Prompts with AI APIs';
  if (/weather.*app/i.test(p)) return 'Production Weather Forecast Application';
  if (/snake.*game/i.test(p)) return 'Classic Arcade Snake Game';
  if (/auth.*flow|login.*page/i.test(p)) return 'Modern Secure Authentication System';
  if (/dashboard/i.test(p)) return 'Executive Analytics Dashboard';

  // Capitalize first 4-6 words as a title
  const words = p.replace(/[^\w\s]/g, '').split(/\s+/).slice(0, 5);
  if (words.length > 0 && words[0]) {
    const capitalized = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    if (capitalized.length > 3) return capitalized;
  }

  switch (type) {
    case 'code': return 'Production Software Engineering Specification';
    case 'research': return 'Deep Research & Literature Synthesis';
    case 'writing': return 'High-Impact Copywriting & Editorial';
    case 'planning': return 'Strategic Execution Roadmap';
    case 'agent': return 'Autonomous Agent Architecture';
    case 'image': return 'High-Fidelity Generative Art Prompt';
    case 'video': return 'Cinematic Video Generation Blueprint';
    case 'automation': return 'End-to-End Workflow Automation';
    default: return 'Optimized AI Execution Prompt';
  }
}

export interface PromptCowboyResult {
  title: string;
  type: PromptCowboyType;
  prompt: string;
  template?: string;
  original: string;
}

/**
 * High-precision deterministic Prompt Cowboy generator.
 * Matches the exact output format shown in promptcowboy.ai screenshots.
 */
export function enhancePromptCowboy(rawPrompt: string, forcedType?: PromptCowboyType): PromptCowboyResult {
  const cleanInput = rawPrompt.trim();
  const effectiveType = (forcedType && forcedType !== 'auto') ? forcedType : detectPromptType(cleanInput);
  const title = generatePromptTitle(cleanInput, effectiveType);

  let promptBody = '';

  switch (effectiveType) {
    case 'code': {
      promptBody = `You are an elite principal software engineer and UI/UX systems architect specializing in building scalable, production-ready applications with modern design aesthetics.

Your core task: Take the following user request and execute it with complete, non-truncated, type-safe code that adheres to industry best practices:
"${cleanInput}"

Execution Process & Technical Specifications:

1. Infer the Real Intent & Architecture:
   - Decompose the requirement into clean modular components, services, and state layers.
   - Establish robust data flow, error boundaries, and input validation schemas.

2. Predict UI Design & Visual Tokens:
   - Visual Theme: Modern sleek dark mode (cyberpunk obsidian or refined charcoal with subtle glow borders and glassmorphism cards).
   - Color Tokens: High-contrast primary accents, muted neutral text, semantic error/success indicators.
   - Component Hierarchy: Responsive grid layout, sticky command header, interactive data tables or charts, and action docks.
   - Micro-Interactions: Smooth hover scaling, loading skeleton states, and optimistic UI transitions.

3. Explicit Assumptions & Defaults:
   - Assuming modern web stack: Next.js (App Router), React 19, TypeScript (strict mode), and Tailwind CSS / Vanilla CSS.
   - Assuming client-side state is handled via modern React hooks or Zustand with local persistence fallback.
   - Assuming all API responses handle loading, error, and empty states gracefully.

4. Step-by-Step Implementation:
   - Step 1: Define TypeScript interfaces and data models.
   - Step 2: Implement core business logic, helpers, and state store.
   - Step 3: Build the UI components with full responsive support and accessibility standards.
   - Step 4: Include verification steps and automated unit/integration test cases.

Quality Standards:
- Zero placeholders: Provide complete, runnable code (no "// TODO: add logic here" or truncated blocks).
- Zero-shot ready: Paste directly into ChatGPT, Claude, or Dedsec AI and get immediate execution.`;
      break;
    }

    case 'writing': {
      promptBody = `You are a world-class copywriter and narrative designer known for punchy, emotionally resonant, zero-fluff prose that converts and captivates.

Your core task: Craft compelling content based on the following request:
"${cleanInput}"

Core Transformation Process:
1. Identify the Core Hook: Lead with an arresting headline or narrative opener that seizes attention immediately.
2. Structure for High Retention:
   - Use dynamic sentence pacing (mix short, rhythmic sentences with detailed explanations).
   - Eliminate corporate jargon, filler, and passive voice.
   - Anchor arguments in concrete real-world examples and emotional benefits.
3. Explicit Audience & Tone Assumptions:
   - Tone: Authoritative yet accessible, confident, and persuasive.
   - Audience: Discerning readers who value high signal-to-noise ratio.
4. Deliverable Format:
   - Headline / Subject line options (3 distinct variations)
   - Polished body text formatted with crisp paragraphs and bullet points
   - Decisive Call to Action (CTA)

Quality Standards:
- Zero clichés: Strictly ban words like "delve", "tapestry", "testament", "revolutionary".
- Direct pasteable: Ready for immediate publishing or distribution.`;
      break;
    }

    case 'research': {
      promptBody = `You are an objective principal researcher and scientific analyst with domain expertise in critical literature synthesis and quantitative investigation.

Your core task: Conduct a thorough, balanced, and evidence-grounded research breakdown of:
"${cleanInput}"

Research Methodology & Execution Steps:
1. Formulate Core Questions: Deconstruct the topic into its primary mechanisms, variables, and controversies.
2. Evidence & Mechanism Breakdown:
   - Present current empirical consensus and peer-reviewed findings.
   - Identify confounding variables, potential biases, and conflicting studies.
   - Rate confidence level (Low / Moderate / High) for critical assertions.
3. Explicit Assumptions & Scope:
   - Assuming contemporary scientific and industry standards.
   - Flag any unverified claims explicitly as "[UNVERIFIED CLAIM]" rather than speculating.
4. Output Structure:
   - Executive Summary (2-3 sentences)
   - Deep Analytical Breakdown with categorized sub-topics
   - Critical Caveats & Counter-Arguments
   - Actionable Takeaways & Next Research Directions`;
      break;
    }

    case 'planning': {
      promptBody = `You are an expert executive operations strategist and project architect specializing in high-velocity execution roadmaps.

Your core task: Develop an exhaustive, actionable strategy and operational roadmap for:
"${cleanInput}"

Strategic Planning Framework:
1. Scope & Objective Definition:
   - Clearly state the North Star metric and primary deliverables.
   - Define concrete Definition of Done (DoD) criteria.
2. Phased Execution Roadmap:
   - Phase 1: Immediate Discovery & Foundation Setup (Days 1-7)
   - Phase 2: Core Build & Iterative Prototyping (Weeks 2-4)
   - Phase 3: Stress Testing, Hardening & Security Audit (Weeks 5-6)
   - Phase 4: Production Rollout & Measurement (Week 7+)
3. Risk Mitigation & Assumptions:
   - Critical path dependencies and bottleneck identification.
   - Risk matrix: High/Medium/Low impact risks paired with concrete contingency plans.
   - Resource requirements and milestone gates.`;
      break;
    }

    case 'agent': {
      promptBody = `You are an autonomous AI agent architect and multi-step state controller specializing in deterministic workflows and tool-calling systems.

Your core task: Design the autonomous persona, decision engine, and tool orchestration schema for:
"${cleanInput}"

Agent System Specification:
1. Agent Persona & System Directive:
   - Identity, core boundaries, decision heuristics, and tone constraints.
2. State Machine & Lifecycle:
   - State 0: Ingestion & Input Validation.
   - State 1: Tool Selection & Parameter Synthesis.
   - State 2: Execution & Output Verification.
   - State 3: Failure Recovery / Self-Correction Loop.
3. Tool Calling Contracts & Schemas:
   - Define exact JSON schemas for available tools.
   - Strict input validation and error boundaries.
4. Safety & Stop Conditions:
   - Explicit max loop iterations, cost guards, and human-in-the-loop triggers.`;
      break;
    }

    case 'image': {
      promptBody = `You are an award-winning creative director and generative visual prompt master specializing in Midjourney v6, FLUX.1, and Stable Diffusion.

Your core task: Generate a hyper-specific, production-grade image generation prompt for:
"${cleanInput}"

Visual Prompt Breakdown:
1. Primary Positive Prompt:
   [Subject & Details] + [Artistic Medium / Camera Optics] + [Lighting & Atmospheric Conditions] + [Color Palette & Grading] + [Compositional Geometry]
2. Technical Camera Specs:
   - Lens: 35mm / 85mm prime lens, f/1.8 aperture, shallow depth of field
   - Lighting: Volumetric god rays, rim lighting, high-dynamic-range (HDR)
   - Resolution: 8k, photorealistic, cinematic color grade
3. Negative Prompt & Artifact Suppression:
   - Exclude: Over-smoothing, plastic textures, blurry details, distorted anatomy, watermarks.`;
      break;
    }

    case 'video': {
      promptBody = `You are a cinematic director and generative video architect specializing in Sora, Runway Gen-3, and Kling AI prompts.

Your core task: Construct a cohesive, temporally stable video generation prompt for:
"${cleanInput}"

Cinematic Direction:
1. Scene Progression & Timing:
   - 0-2s: Establishing shot with dynamic camera push-in.
   - 2-4s: Focal subject interaction with environmental depth.
   - 4-6s: Climax motion and smooth transition.
2. Camera Optics & Motion Dynamics:
   - Camera: Steadicam tracking shot, 4K 24fps film grain, cinematic anamorphic bokeh.
   - Lighting & Weather: Volumetric golden hour illumination with realistic wind and particle physics.
3. Temporal Consistency Guardrails:
   - Maintain constant character appearance, continuous lighting direction, and zero morphing artifacts.`;
      break;
    }

    case 'automation': {
      promptBody = `You are a senior integration architect and workflow automation specialist specializing in Zapier, N8N, Make, and webhook pipelines.

Your core task: Design a fault-tolerant, automated workflow pipeline for:
"${cleanInput}"

Workflow Architecture:
1. Trigger Event & Schema:
   - Webhook endpoint or polling interval specifications.
   - Payload verification and deduplication.
2. Step-by-Step Data Transformation:
   - Step 1: Parse and normalize incoming JSON payload.
   - Step 2: Query / cross-reference external database or API.
   - Step 3: Conditional routing based on business logic.
   - Step 4: Dispatch formatted notification / update target service.
3. Error Handling & Retry Policies:
   - Exponential backoff with jitter for transient 429/5xx errors.
   - Dead letter queue (DLQ) for malformed payloads.`;
      break;
    }

    default: {
      // Standard / Auto
      promptBody = `You are a world-class prompt enhancement system designed to take rough, incomplete, or poorly-formed user requests and transform them into polished, executable prompts optimized for AI execution.

Your core task: Accept a lazy or unrefined prompt as input, then output a significantly improved version that is clear, precise, actionable, and likely to produce excellent results on the first attempt.
"${cleanInput}"

Core Transformation Process:
1. Infer the Real Intent — Extract the genuine goal buried in casual language. If the request is rough or unclear, use reasoning to surface what is actually needed.
2. Predict Missing Context & Technical Details:
   - Identify gaps in audience, format, constraints, and architecture.
   - For technical/UI tasks: predict frameworks, component structures, styling conventions, and state flow.
3. Design for Execution:
   - Structure the prompt with clear operational steps and role definition.
   - Include explicit edge-case handling, input validation, and boundary conditions.
4. Encode Assumptions Explicitly:
   - Surface assumptions transparently: "Assuming [X], the prompt directs toward [Y]".
5. Strict Quality Standards:
   - Zero-shot ready: Paste directly into ChatGPT, Claude, or Dedsec AI and get immediate execution.
   - Complete implementation with zero placeholders or truncated blocks.`;
      break;
    }
  }

  // Generate template version with bracketed placeholders
  const templateBody = promptBody
    .replace(new RegExp(cleanInput, 'g'), '[INSERT SPECIFIC OBJECTIVE OR DATA]')
    .replace(/Next\.js/g, '[FRAMEWORK: Next.js / Vite / FastAPI]')
    .replace(/Tailwind CSS/g, '[STYLING: Tailwind / CSS / SASS]');

  return {
    title,
    type: effectiveType,
    prompt: promptBody,
    template: templateBody,
    original: cleanInput
  };
}

export interface StreamPromptCowboyOptions {
  prompt: string;
  type?: PromptCowboyType;
  modelId?: string;
  onDelta?: (chunk: string, fullText: string) => void;
  onStatus?: (status: string) => void;
  signal?: AbortSignal;
}

/**
 * Streams enhanced prompt from the API route /api/prompt/enhance
 * with instant deterministic fallback to enhancePromptCowboy.
 */
export async function streamPromptCowboy(options: StreamPromptCowboyOptions): Promise<PromptCowboyResult> {
  const { prompt, type = 'auto', modelId, onDelta, onStatus, signal } = options;
  const cleanPrompt = prompt.trim();

  let fullText = '';
  let extractedTitle = '';

  try {
    const res = await fetch('/api/prompt/enhance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: cleanPrompt,
        type,
        modelId
      }),
      signal
    });

    if (!res.ok) {
      throw new Error(`API responded with ${res.status}`);
    }

    if (!res.body) throw new Error('No response body');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const dataStr = trimmed.slice(6);
        if (dataStr === '[DONE]') continue;

        try {
          const parsed = JSON.parse(dataStr);
          if (parsed.type === 'delta' && parsed.text) {
            fullText += parsed.text;
            onDelta?.(parsed.text, fullText);
          } else if (parsed.type === 'title') {
            extractedTitle = parsed.title;
          } else if (parsed.type === 'status') {
            onStatus?.(parsed.detail || parsed.state);
          }
        } catch {
          // ignore
        }
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError') throw err;
    console.warn('API stream failed or offline, using high-precision Prompt Cowboy fallback:', err);
    // Instant fallback
    return enhancePromptCowboy(cleanPrompt, type);
  }

  // Parse title from generated markdown if title wasn't emitted separately
  if (!extractedTitle && fullText.startsWith('# ')) {
    const firstLineEnd = fullText.indexOf('\n');
    if (firstLineEnd > 2) {
      extractedTitle = fullText.slice(2, firstLineEnd).trim();
      fullText = fullText.slice(firstLineEnd).trim();
    }
  }

  if (!extractedTitle) {
    extractedTitle = generatePromptTitle(cleanPrompt, type);
  }

  return {
    title: extractedTitle,
    type,
    prompt: fullText || enhancePromptCowboy(cleanPrompt, type).prompt,
    original: cleanPrompt
  };
}

/**
 * Backward compatibility function for modules expecting detectPromptTaskType
 */
export function detectPromptTaskType(rawPrompt: string): PromptTaskType {
  const t = detectPromptType(rawPrompt);
  if (t === 'code') return 'coding';
  if (t === 'writing') return 'creative_writing';
  if (t === 'agent') return 'agent_workflow';
  if (t === 'auto') return 'standard';
  return t;
}

/**
 * Backward compatibility function for modules expecting enhancePrompt
 */
export function enhancePrompt(
  lazyInput: string,
  forcedTaskType?: PromptTaskType,
  contextMeta?: { activeModel?: string; workspaceFiles?: string[] }
) {
  const t: PromptCowboyType =
    forcedTaskType === 'coding'
      ? 'code'
      : forcedTaskType === 'creative_writing'
      ? 'writing'
      : forcedTaskType === 'agent_workflow'
      ? 'agent'
      : (forcedTaskType as PromptCowboyType) || 'auto';

  const res = enhancePromptCowboy(lazyInput, t);

  return {
    original: lazyInput,
    taskType: forcedTaskType || 'coding',
    taskName: res.title,
    taskIcon: '⚡',
    technique: 'Prompt Cowboy Framework',
    rctfc: {
      role: 'Elite Domain Expert & Systems Architect',
      context: `Target Environment: ${contextMeta?.activeModel || 'Advanced AI'}`,
      task: lazyInput,
      format: 'Complete, production-ready implementation',
      constraints: 'Zero placeholders, strict type-safety'
    },
    fullPrompt: res.prompt
  };
}
