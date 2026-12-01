import type { FeverDreamRun } from './feverDream';
import type { EgoChoiceOption } from './types';

export type FeverAiProvider = 'gemini' | 'openai' | 'anthropic';

export interface LiveFeverScenario {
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

export interface LiveFeverResponse {
  ok: boolean;
  provider?: FeverAiProvider;
  model?: string;
  scenario?: LiveFeverScenario;
  reason?: string;
  message?: string;
}

export interface FeverServerStatus {
  configured: boolean;
  provider: string | null;
  model: string | null;
}

const KEY_STORAGE = 'afterHoursFeverAiKey_v1';
const PROVIDER_STORAGE = 'afterHoursFeverAiProvider_v1';

export function getSavedFeverKey(): { provider: FeverAiProvider; apiKey: string } {
  try {
    const apiKey = localStorage.getItem(KEY_STORAGE) || '';
    const rawProv = localStorage.getItem(PROVIDER_STORAGE) || 'gemini';
    const provider: FeverAiProvider =
      rawProv === 'openai' || rawProv === 'anthropic' ? rawProv : 'gemini';
    return { provider, apiKey };
  } catch {
    return { provider: 'gemini', apiKey: '' };
  }
}

export function saveFeverKey(provider: FeverAiProvider, apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      localStorage.removeItem(KEY_STORAGE);
    } else {
      localStorage.setItem(KEY_STORAGE, trimmed);
    }
    localStorage.setItem(PROVIDER_STORAGE, provider);
  } catch {
    // ignore private mode
  }
}

export async function checkFeverServerStatus(): Promise<FeverServerStatus> {
  try {
    const resp = await fetch('/api/fever-dream', { method: 'GET' });
    if (!resp.ok) return { configured: false, provider: null, model: null };
    const data = (await resp.json()) as {
      configured?: boolean;
      provider?: string | null;
      model?: string | null;
    };
    return {
      configured: Boolean(data.configured),
      provider: data.provider ?? null,
      model: data.model ?? null,
    };
  } catch {
    return { configured: false, provider: null, model: null };
  }
}

export async function fetchLiveFeverScenario(params: {
  stageIndex: number;
  clock: string;
  seed: number;
  playerChar: string;
  previousChoices: string[];
}): Promise<LiveFeverResponse> {
  const saved = getSavedFeverKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const resp = await fetch('/api/fever-dream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        stageIndex: params.stageIndex,
        clock: params.clock,
        seed: params.seed,
        playerChar: params.playerChar,
        previousChoices: params.previousChoices,
        customProvider: saved.apiKey ? saved.provider : undefined,
        customApiKey: saved.apiKey || undefined,
      }),
    });
    if (!resp.ok) {
      return { ok: false, reason: 'HTTP_ERROR', message: `HTTP ${resp.status}` };
    }
    return (await resp.json()) as LiveFeverResponse;
  } catch (err) {
    return {
      ok: false,
      reason: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Request failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Hot-swaps an on-demand AI-generated scenario directly into an active FeverDreamRun
 * for the specified stageIndex, keeping all gameplay mechanics & Super-Monster archetypes intact.
 */
export function applyLiveFeverScenario(
  run: FeverDreamRun,
  stageIndex: number,
  scenario: LiveFeverScenario,
  modelLabel: string
): boolean {
  const st = run.stages[stageIndex];
  if (!st) return false;

  st.title = scenario.stageTitle;
  st.landmark = scenario.location;
  st.subtitle = `LIVE ${modelLabel.toUpperCase()} · ${scenario.location}`;
  st.objective = scenario.objective;

  const cs = run.cutscenes[st.introCutsceneId];
  if (cs && scenario.cutscenePanels.length > 0) {
    cs.panels.forEach((panel, idx) => {
      const livePanel = scenario.cutscenePanels[idx];
      if (!livePanel) return;
      panel.speaker = livePanel.speaker;
      panel.location = scenario.location;
      panel.text = livePanel.text;
    });
  }

  const ego = run.egoEncounters[st.egoEncounterId];
  if (ego && scenario.egoEncounter) {
    ego.character = scenario.egoEncounter.character;
    ego.location = scenario.location;
    ego.prompt = scenario.egoEncounter.prompt;
    const baseOpts = ego.options;
    const updated: EgoChoiceOption[] = baseOpts.map((baseOpt, idx) => {
      const liveOpt =
        scenario.egoEncounter.options.find((o) => o.tier === baseOpt.tier) ||
        scenario.egoEncounter.options[idx];
      if (!liveOpt) return baseOpt;
      return {
        ...baseOpt,
        label: liveOpt.label,
        quote: liveOpt.quote,
        responseSpeaker: liveOpt.responseSpeaker,
        responseText: liveOpt.responseText,
        auditLine: liveOpt.auditLine,
        monsterName: baseOpt.tier === 'seduce' ? liveOpt.monsterName || baseOpt.monsterName : baseOpt.monsterName,
        monsterTaunt: baseOpt.tier === 'seduce' ? liveOpt.monsterTaunt || baseOpt.monsterTaunt : baseOpt.monsterTaunt,
      };
    });
    ego.options = updated;
  }

  if (scenario.koBarks.length > 0) {
    run.koBarks = [...scenario.koBarks];
  }
  if (scenario.stressBarks.length > 0) {
    run.stressBarks = [...scenario.stressBarks];
  }

  return true;
}
