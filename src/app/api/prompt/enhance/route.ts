import { NextRequest } from 'next/server';
import { ModelRouter } from '@/lib/providers/router';
import {
  PromptCowboyType,
  detectPromptType,
  generatePromptTitle,
  enhancePromptCowboy
} from '@/lib/context/prompt-enhancer';

export const runtime = 'nodejs';

interface EnhanceRequestBody {
  prompt: string;
  type?: PromptCowboyType;
  modelId?: string;
  providerId?: string;
}

function buildPromptCowboySystemDirective(promptType: PromptCowboyType): string {
  const typeSpecificInstructions: Record<PromptCowboyType, string> = {
    auto: `Detect the user's core intent (code, writing, planning, research, design, etc.) and tailor the enhanced prompt accordingly.`,
    standard: `Create an all-purpose, highly rigorous execution prompt that works flawlessly across any AI system.`,
    code: `Focus on development, system architecture, and UI design:
- Predict modern UI design aesthetics (sleek dark mode, cyberpunk obsidian, glassmorphism, glowing micro-borders, clean color tokens).
- Predict component hierarchy (Header, Stats Grid, Interactive Canvas/Feed, Action Dock) and UX micro-interactions.
- Specify exact frameworks, libraries, and typing (Next.js, React 19, TypeScript, Tailwind/CSS).
- Explicitly state assumptions: "Assuming [X], the prompt directs toward [Y]".
- Demand zero placeholders and complete runnable code.`,
    research: `Focus on evidence-based synthesis: formulate core questions, analytical breakdown, caveats, counter-arguments, and confidence ratings.`,
    writing: `Focus on high-impact copywriting: arresting headlines/hooks, audience targeting, dynamic sentence rhythm, tone constraints, and zero corporate clichés.`,
    planning: `Focus on operations and strategy: North Star metric, phased timeline roadmap, risk mitigation matrix, and definition of done.`,
    agent: `Focus on autonomous workflows: agent persona, state machine lifecycle, tool calling schemas, and error self-correction loops.`,
    image: `Focus on generative art: subject details, artistic style, camera optics (lens, f-stop), volumetric lighting, color palette, and negative prompt.`,
    video: `Focus on generative video: scene progression, dynamic camera motion (Steadicam, drone, pan), temporal consistency, and lighting continuity.`,
    automation: `Focus on workflow automation: trigger schemas, data normalization, conditional routing, webhook actions, and error retry policies.`
  };

  const specific = typeSpecificInstructions[promptType] || typeSpecificInstructions.auto;

  return `You are a world-class prompt enhancement system inspired by Prompt Cowboy.
Your core task: Accept a lazy or unrefined user prompt and output a significantly improved, professional-grade, executable prompt.

PROMPT TYPE: [${promptType.toUpperCase()}]
${specific}

STRICT OUTPUT RULES:
1. First line MUST be the title in markdown format: "# [Descriptive Title Here]"
2. Second line must be blank.
3. Then immediately output the enhanced prompt itself.
4. Structure the enhanced prompt professionally:
   - Persona / Role definition
   - Core Task definition
   - Core transformation process / Phased execution steps
   - Explicit Assumptions ("Assuming [X], the prompt directs toward [Y]")
   - Strict Quality Standards & Constraints (zero placeholders, complete execution)
5. CRITICAL: NEVER output any introductory pleasantries, explanations, or meta-commentary ("Sure, here is your prompt:", "I used model X", etc.).
6. Output ONLY the title and the enhanced prompt.`;
}

export async function POST(req: NextRequest) {
  try {
    const body: EnhanceRequestBody = await req.json();
    const { prompt, type = 'auto', modelId, providerId } = body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return new Response(JSON.stringify({ error: 'Valid prompt string is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const cleanPrompt = prompt.trim();
    const effectiveType = type === 'auto' ? detectPromptType(cleanPrompt) : type;
    const fallback = enhancePromptCowboy(cleanPrompt, effectiveType);
    const systemDirective = buildPromptCowboySystemDirective(effectiveType);

    const messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }> = [
      {
        role: 'system',
        content: systemDirective
      },
      {
        role: 'user',
        content: `Transform this lazy prompt into a world-class prompt:\n"""\n${cleanPrompt}\n"""`
      }
    ];

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let fullGeneratedText = '';
        let titleEmitted = false;
        let titleBuffer = '';

        try {
          let isDummyMessage = false;
          let bufferAccumulated = '';
          const DUMMY_DETECTION_THRESHOLD = 80;

          for await (const chunk of ModelRouter.stream({
            conversationId: `enhancer-${Date.now()}`,
            messages,
            modelId: modelId || 'auto-agent',
            providerId,
            temperature: 0.6,
            topP: 0.9,
            higherIntelligence: true
          })) {
            if (chunk.type === 'delta' && chunk.data.text) {
              const text = chunk.data.text;
              fullGeneratedText += text;

              // If we already detected dummy fallback, skip collecting real stream
              if (isDummyMessage) continue;

              // Buffer initial text to check for dummy fallback
              if (bufferAccumulated.length < DUMMY_DETECTION_THRESHOLD) {
                bufferAccumulated += text;

                // Check if it's the dummy fallback
                if (
                  bufferAccumulated.includes("I've received your query") ||
                  bufferAccumulated.includes("please ensure an active AI model") ||
                  bufferAccumulated.includes("Settings > API Providers") ||
                  bufferAccumulated.includes("kivi key")
                ) {
                  isDummyMessage = true;
                  continue;
                }

                // If buffer reached threshold and is legitimate, emit all buffered text
                if (bufferAccumulated.length >= DUMMY_DETECTION_THRESHOLD) {
                  // Check title from buffer
                  if (!titleEmitted && bufferAccumulated.includes('\n')) {
                    const firstLine = bufferAccumulated.split('\n')[0].trim();
                    if (firstLine.startsWith('# ')) {
                      const cleanTitle = firstLine.replace(/^#\s*/, '').trim();
                      controller.enqueue(
                        encoder.encode(
                          `data: ${JSON.stringify({ type: 'title', title: cleanTitle })}\n\n`
                        )
                      );
                      titleEmitted = true;
                    }
                  }

                  controller.enqueue(
                    encoder.encode(
                      `data: ${JSON.stringify({ type: 'delta', text: bufferAccumulated })}\n\n`
                    )
                  );
                }
                continue;
              }

              // Normal streaming for legitimate model completion
              if (!titleEmitted && text.includes('\n')) {
                const lines = fullGeneratedText.split('\n');
                if (lines[0].trim().startsWith('# ')) {
                  const cleanTitle = lines[0].trim().replace(/^#\s*/, '').trim();
                  controller.enqueue(
                    encoder.encode(
                      `data: ${JSON.stringify({ type: 'title', title: cleanTitle })}\n\n`
                    )
                  );
                  titleEmitted = true;
                }
              }

              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ type: 'delta', text })}\n\n`
                )
              );
            } else if (chunk.type === 'error') {
              throw new Error(chunk.data.message || 'Model inference failed');
            }
          }

          // If stream ended with a dummy message or had less than threshold but was legitimate
          if (isDummyMessage || !fullGeneratedText.trim()) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'title', title: fallback.title })}\n\n`
              )
            );
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: 'delta',
                  text: `# ${fallback.title}\n\n${fallback.prompt}`
                })}\n\n`
              )
            );
          } else if (bufferAccumulated.length > 0 && bufferAccumulated.length < DUMMY_DETECTION_THRESHOLD) {
            // Flush remaining buffer if legitimate
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'delta', text: bufferAccumulated })}\n\n`
              )
            );
          }

          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
        } catch (err: any) {
          console.warn('Enhancer live stream fell back to deterministic generator:', err?.message);
          // Stream the deterministic fallback smoothly so client gets perfect result
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'title',
                title: fallback.title
              })}\n\n`
            )
          );
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'delta',
                text: `# ${fallback.title}\n\n${fallback.prompt}`
              })}\n\n`
            )
          );
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive'
      }
    });
  } catch (error: any) {
    console.error('Enhancer API route failed:', error);
    return new Response(JSON.stringify({ error: error?.message || 'Server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
