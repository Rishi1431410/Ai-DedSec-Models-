import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/storage';
import { decryptSecret } from '@/lib/crypto';
import { getAuthenticatedUserFromRequest } from '@/lib/auth/auth-service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedUserFromRequest(req);
    const formData = await req.formData();
    const audioFile = formData.get('file') as Blob | null;

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 });
    }

    // 1. Locate best provider with Whisper capability (Groq is fastest, then OpenAI)
    const providers = db.getProviders();
    const groqProv = providers.find((p) => p.id === 'prov-groq' || /groq/i.test(p.name));
    const openaiProv = providers.find((p) => p.id === 'prov-openai' || /openai/i.test(p.name));

    let whisperEndpoint = 'https://api.groq.com/openai/v1/audio/transcriptions';
    let whisperModel = 'whisper-large-v3-turbo';
    let apiKey: string | undefined = undefined;

    // Check Groq first
    if (groqProv && groqProv.isEnabled) {
      if (session?.userId) {
        apiKey = db.getUserCustomApiKey(session.userId, groqProv.id);
      }
      if (!apiKey && (session?.role === 'admin' || !session?.userId)) {
        const raw = db.getRawProvider(groqProv.id);
        apiKey = raw?.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : undefined;
      }
      if (apiKey) {
        whisperEndpoint = `${groqProv.baseUrl.replace(/\/+$/, '')}/audio/transcriptions`;
        whisperModel = 'whisper-large-v3-turbo';
      }
    }

    // Check OpenAI next if no Groq key
    if (!apiKey && openaiProv && openaiProv.isEnabled) {
      if (session?.userId) {
        apiKey = db.getUserCustomApiKey(session.userId, openaiProv.id);
      }
      if (!apiKey && (session?.role === 'admin' || !session?.userId)) {
        const raw = db.getRawProvider(openaiProv.id);
        apiKey = raw?.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : undefined;
      }
      if (apiKey) {
        whisperEndpoint = `${openaiProv.baseUrl.replace(/\/+$/, '')}/audio/transcriptions`;
        whisperModel = 'whisper-1';
      }
    }

    // If still no key, search all providers for any active key
    if (!apiKey) {
      for (const p of providers) {
        if (!p.isEnabled) continue;
        let testKey = session?.userId ? db.getUserCustomApiKey(session.userId, p.id) : undefined;
        if (!testKey && (session?.role === 'admin' || !session?.userId)) {
          const raw = db.getRawProvider(p.id);
          testKey = raw?.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : undefined;
        }
        if (testKey && (p.baseUrl.includes('groq') || p.baseUrl.includes('openai'))) {
          apiKey = testKey;
          whisperEndpoint = `${p.baseUrl.replace(/\/+$/, '')}/audio/transcriptions`;
          whisperModel = p.baseUrl.includes('groq') ? 'whisper-large-v3-turbo' : 'whisper-1';
          break;
        }
      }
    }

    if (!apiKey) {
      return NextResponse.json({
        error: 'No active Groq or OpenAI API key found for audio transcription. Please add your API key in Settings.'
      }, { status: 400 });
    }

    // Prepare Whisper multipart request
    const outboundFormData = new FormData();
    outboundFormData.append('file', audioFile, 'voice_recording.webm');
    outboundFormData.append('model', whisperModel);
    outboundFormData.append('response_format', 'json');

    const res = await fetch(whisperEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      body: outboundFormData
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn('Whisper transcription error from endpoint:', errText);
      return NextResponse.json({ error: `Transcription failed (${res.status}): ${errText}` }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json({
      text: data.text || '',
      model: whisperModel
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown transcription error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
