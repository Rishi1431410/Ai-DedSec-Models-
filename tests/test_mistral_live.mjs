import { db } from '../src/lib/storage.ts';
import { decryptSecret } from '../src/lib/crypto.ts';

async function testMistralKey() {
  const providers = db.getProviders();
  const mistral = providers.find(p => p.name === 'Mistral');
  console.log('Mistral provider:', mistral);
  const raw = db.getRawProvider(mistral.id);
  const apiKey = raw.apiKeyEnc ? decryptSecret(raw.apiKeyEnc) : null;
  console.log('Mistral API Key length:', apiKey ? apiKey.length : 0);
  
  if (apiKey) {
    try {
      const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'codestral-2508',
          messages: [{ role: 'user', content: 'Say hello in Python' }],
          max_tokens: 30
        })
      });
      console.log('Mistral API response status:', res.status);
      const json = await res.json();
      console.log('Mistral response preview:', JSON.stringify(json).slice(0, 200));
    } catch (e) {
      console.error('Mistral error:', e.message);
    }
  }
}

testMistralKey().catch(console.error);
