import type { IncomingMessage, ServerResponse } from 'node:http';

type ProviderId = 'gemini' | 'openai' | 'anthropic';

interface VercelReq extends IncomingMessage {
  body?: unknown;
}

interface VercelRes extends ServerResponse {
  status?: (code: number) => VercelRes;
  json?: (payload: unknown) => void;
}

export interface LiveFeverScenarioPayload {
  stageTitle: string;
  location: string;
  objective: string;
  cutscenePanels: Array<{
    speaker: string;
    text: string;
  }>;
  egoEncounter: {
    character: string;
    prompt: string;
    options: Array<{
      tier: 'safe' | 'spicy' | 'unhinged' | 'seduce';
      label: string;
      quote: string;
      responseSpeaker: string;
      responseText: string;
      auditLine: string;
      monsterName?: string;
      monsterTaunt?: string;
    }>;
  };
  koBarks: string[];
  stressBarks: string[];
}

function sendJson(res: VercelRes, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: VercelReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function resolveProvider(customProvider?: unknown, customApiKey?: unknown): {
  provider: ProviderId;
  apiKey: string;
  model: string;
} | null {
  const keyStr = typeof customApiKey === 'string' ? customApiKey.trim() : '';
  const provStr = typeof customProvider === 'string' ? customProvider.trim().toLowerCase() : '';

  if (keyStr) {
    if (provStr === 'openai' || (!provStr && keyStr.startsWith('sk-') && !keyStr.startsWith('sk-ant-'))) {
      return { provider: 'openai', apiKey: keyStr, model: 'gpt-4o-mini' };
    }
    if (provStr === 'anthropic' || (!provStr && keyStr.startsWith('sk-ant-'))) {
      return { provider: 'anthropic', apiKey: keyStr, model: 'claude-3-5-haiku-latest' };
    }
    return { provider: 'gemini', apiKey: keyStr, model: 'gemini-2.5-flash' };
  }

  if (process.env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-latest',
    };
  }
  return null;
}

function buildSystemPrompt(): string {
  return [
    'You are the live scenario writer for AFTER HOURS: THE VIDEO GAME — a surreal 1985 SoHo neo-noir arcade brawler inspired by Martin Scorsese\'s film After Hours (1985).',
    'Write a brand-new, wickedly funny, paranoid, Kafkaesque Fever Dream stage scenario.',
    'Keep references grounded in 1985 SoHo NYC & After Hours motifs: lost $20 bills flying out cab windows, $1.50 subway fare at midnight, plaster-of-Paris bagels, Henry Miller, Terminal Bar, Club Berlin Mohawk Night, Mister Softee vigilante mobs, Martin Scorsese ranting about Catholicism & nothingness, Talking Heads existential dread, and women who turn into giant horror monsters if you kiss them.',
    'All text will be rendered in an uppercase retro 16-bit pixel font. Use clean ASCII punctuation only (no emoji, no markdown, keep lines punchy and concise).',
    'Return ONLY valid JSON matching this exact schema:',
    JSON.stringify({
      stageTitle: 'FEVER X: SHORT PUNCHY TITLE (max 28 chars)',
      location: 'SURREAL 1985 SOHO LOCATION (max 34 chars)',
      objective: 'CLEAR ACTION GOAL FOR THIS STAGE (max 56 chars)',
      cutscenePanels: [
        { speaker: 'CHARACTER NAME', text: '2-sentence surreal intro line (max 150 chars)' },
        { speaker: 'CHARACTER NAME', text: '2-sentence escalating twist + mission hook (max 150 chars)' },
      ],
      egoEncounter: {
        character: 'WOMAN OR ECCENTRIC SOHO FIGURE (max 26 chars)',
        prompt: 'Surreal 1985 SoHo setup question (max 140 chars)',
        options: [
          {
            tier: 'safe',
            label: 'POLITE: short choice (max 64 chars)',
            quote: 'PAUL: "..." (max 110 chars)',
            responseSpeaker: 'SPEAKER',
            responseText: '"..." (max 110 chars)',
            auditLine: 'SHORT LOG LINE (max 42 chars)',
          },
          {
            tier: 'spicy',
            label: 'TALK DIRTY: short choice (max 64 chars)',
            quote: 'PAUL: "..." (max 110 chars)',
            responseSpeaker: 'SPEAKER',
            responseText: '"..." (max 110 chars)',
            auditLine: 'SHORT LOG LINE (max 42 chars)',
          },
          {
            tier: 'unhinged',
            label: 'UNHINGED: short choice (max 64 chars)',
            quote: 'PAUL: "..." (max 110 chars)',
            responseSpeaker: 'SPEAKER',
            responseText: '"..." (max 110 chars)',
            auditLine: 'SHORT LOG LINE (max 42 chars)',
          },
          {
            tier: 'seduce',
            label: 'KISS HER!! short risky romance move (max 64 chars)',
            quote: 'PAUL: *Kisses her...* "Wait—..." (max 110 chars)',
            responseSpeaker: 'MONSTER NAME',
            responseText: '"Horror transformation scream!" (max 115 chars)',
            auditLine: 'KISSED HER -> MONSTER NAME (max 42 chars)',
            monsterName: 'SHORT TRAIT MONSTER NAME (max 22 chars)',
            monsterTaunt: 'SHORT BATTLE CRY (max 30 chars)',
          },
        ],
      },
      koBarks: ['6 short 2-4 word enemy KO yells'],
      stressBarks: ['4 short paranoid inner-monologue thoughts'],
    }),
  ].join('\n');
}

function buildUserPrompt(params: {
  stageIndex: number;
  clock: string;
  seed: number;
  playerChar: string;
  previousChoices: string[];
}): string {
  const history =
    params.previousChoices.length > 0
      ? `Previous events in this run (riff on these!): ${params.previousChoices.slice(-5).join(' | ')}`
      : 'This is the opening of the Fever Dream run — Paul just clocked out of Metropolitan Life at 9:00 PM.';
  return [
    `Generate Stage ${params.stageIndex + 1} of 6 for Fever Dream run #${params.seed}.`,
    `Impossible Clock: ${params.clock}. Playable Hero: ${params.playerChar.toUpperCase()}.`,
    history,
    'Make this stage wildly inventive, distinct from the standard movie script, and genuinely funny.',
  ].join('\n');
}

async function callModel(
  provider: ProviderId,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 1.05,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!resp.ok) {
      throw new Error(`Gemini API ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
    }
    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned empty response');
    return text;
  }

  if (provider === 'openai') {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 1.05,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!resp.ok) {
      throw new Error(`OpenAI API ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
    }
    const json = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error('OpenAI returned empty response');
    return text;
  }

  // Anthropic Messages API
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1100,
      temperature: 1.0,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });
  if (!resp.ok) {
    throw new Error(`Anthropic API ${resp.status}: ${(await resp.text()).slice(0, 180)}`);
  }
  const json = (await resp.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const text = json.content?.find((c) => c.type === 'text')?.text;
  if (!text) throw new Error('Anthropic returned empty response');
  return text;
}

function cleanText(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model response did not contain JSON');
  }
  return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
}

function sanitizeScenario(raw: Record<string, unknown>, stageIndex: number): LiveFeverScenarioPayload {
  const rawPanels = Array.isArray(raw.cutscenePanels) ? raw.cutscenePanels : [];
  const panels = [0, 1].map((idx) => {
    const p = (rawPanels[idx] && typeof rawPanels[idx] === 'object'
      ? rawPanels[idx]
      : {}) as Record<string, unknown>;
    return {
      speaker: cleanText(p.speaker, 24, idx === 0 ? 'PAUL HACKETT' : 'SOHO STRANGER'),
      text: cleanText(
        p.text,
        175,
        'THE NEON STREETS SHIFTED AGAIN AND YOUR LAST $20 JUST EVAPORATED INTO SOHO FOG!'
      ),
    };
  });

  const rawEgo = (raw.egoEncounter && typeof raw.egoEncounter === 'object'
    ? raw.egoEncounter
    : {}) as Record<string, unknown>;
  const rawOpts = Array.isArray(rawEgo.options) ? rawEgo.options : [];
  const tiers: Array<'safe' | 'spicy' | 'unhinged' | 'seduce'> = ['safe', 'spicy', 'unhinged', 'seduce'];
  const options = tiers.map((tier, idx) => {
    const match =
      (rawOpts.find(
        (o) => o && typeof o === 'object' && (o as Record<string, unknown>).tier === tier
      ) as Record<string, unknown> | undefined) ||
      (rawOpts[idx] && typeof rawOpts[idx] === 'object' ? (rawOpts[idx] as Record<string, unknown>) : {});
    return {
      tier,
      label: cleanText(match.label, 72, `${tier.toUpperCase()}: IMPROVISE THROUGH THE NIGHTMARE!`),
      quote: cleanText(match.quote, 130, 'PAUL: "I JUST NEED $1.50 FOR THE 6 TRAIN!!"'),
      responseSpeaker: cleanText(match.responseSpeaker, 24, cleanText(rawEgo.character, 24, 'SOHO NIGHTMARE')),
      responseText: cleanText(match.responseText, 130, '"NOBODY LEAVES SOHO BEFORE 9:00 AM, PAUL!!"'),
      auditLine: cleanText(match.auditLine, 48, `FEVER STAGE ${stageIndex + 1}: CHOSE ${tier.toUpperCase()}`),
      monsterName: tier === 'seduce' ? cleanText(match.monsterName, 24, 'SOHO NIGHTMARE') : undefined,
      monsterTaunt: tier === 'seduce' ? cleanText(match.monsterTaunt, 34, 'I WILL BITE YOUR HEAD OFF!!') : undefined,
    };
  });

  const koBarks = (Array.isArray(raw.koBarks) ? raw.koBarks : [])
    .map((b) => cleanText(b, 26, ''))
    .filter(Boolean)
    .slice(0, 8);
  const stressBarks = (Array.isArray(raw.stressBarks) ? raw.stressBarks : [])
    .map((b) => cleanText(b, 42, ''))
    .filter(Boolean)
    .slice(0, 6);

  return {
    stageTitle: cleanText(raw.stageTitle, 32, `FEVER ${stageIndex + 1}: SOHO DELIRIUM`),
    location: cleanText(raw.location, 38, 'HOWARD ST. MIRROR LABYRINTH'),
    objective: cleanText(raw.objective, 64, 'FIGHT THROUGH THE FEVER DREAM & REACH 9:00 AM!'),
    cutscenePanels: panels,
    egoEncounter: {
      character: cleanText(rawEgo.character, 28, 'SOHO APPARITION'),
      prompt: cleanText(rawEgo.prompt, 155, 'A familiar stranger grins beneath a flickering neon cross: "Ready to lose your mind, Paul?"'),
      options,
    },
    koBarks: koBarks.length >= 3 ? koBarks : ['SAME AS IT EVER WAS!!', 'MY $20!!', 'PURE KAFKA!!'],
    stressBarks:
      stressBarks.length >= 2
        ? stressBarks
        : ['HOW DID I GET HERE?!', 'WAIT... IS THIS STILL SOHO?!'],
  };
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method === 'GET') {
    const resolved = resolveProvider();
    sendJson(res, 200, {
      ok: true,
      configured: Boolean(resolved),
      provider: resolved?.provider ?? null,
      model: resolved?.model ?? null,
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const resolved = resolveProvider(body.customProvider, body.customApiKey);
    if (!resolved) {
      sendJson(res, 200, {
        ok: false,
        reason: 'NO_API_KEY',
        message: 'Set GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY on Vercel (or add a key in FEVER AI settings).',
      });
      return;
    }

    const stageIndex = Math.max(0, Math.min(5, Number(body.stageIndex) || 0));
    const clock = cleanText(body.clock, 16, '3:33 AM');
    const seed = Number(body.seed) || 1985;
    const playerChar = cleanText(body.playerChar, 16, 'paul');
    const previousChoices = Array.isArray(body.previousChoices)
      ? body.previousChoices.map((x) => cleanText(x, 60, '')).filter(Boolean)
      : [];

    const rawText = await callModel(
      resolved.provider,
      resolved.apiKey,
      resolved.model,
      buildSystemPrompt(),
      buildUserPrompt({ stageIndex, clock, seed, playerChar, previousChoices })
    );
    const parsed = extractJsonObject(rawText);
    const scenario = sanitizeScenario(parsed, stageIndex);

    sendJson(res, 200, {
      ok: true,
      provider: resolved.provider,
      model: resolved.model,
      scenario,
    });
  } catch (err) {
    sendJson(res, 200, {
      ok: false,
      reason: 'MODEL_ERROR',
      message: err instanceof Error ? err.message : 'Live scenario generation failed',
    });
  }
}
