import { MusicPlayer, renderOfflineTrackSample, STUDIO_TRACKS } from './audio/music';
import { AudioEffectsBus } from './audio/effects';
import { StudioInstruments } from './audio/instruments';
import { ALL_SFX_NAMES, playFoleyOnBus, RetroSynth } from './audio/synth';
import { BTN_ATTACK, BTN_START, FIXED_DT, VIEW_H, VIEW_W } from './game/constants';
import { GameEngine } from './game/engine';
import {
  checkFeverServerStatus,
  fetchLiveFeverScenario,
  getSavedFeverKey,
  saveFeverKey,
  type FeverAiProvider,
} from './game/feverDreamApi';
import { InputManager } from './game/input';
import type { InputState, NetGameEvent, PlayableId } from './game/types';
import { MultiplayerClient } from './net/client';
import { preloadCutsceneArt } from './render/cutsceneImages';
import { GameRenderer } from './render/renderer';
import { initTouchControls } from './ui/touchControls';

const HIGHSCORE_KEY = 'after_hours_1985_highscore';

function bootstrap(): void {
  preloadCutsceneArt();
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #game-canvas');

  const synth = new RetroSynth();
  const music = new MusicPlayer(synth);
  const engine = new GameEngine();
  const renderer = new GameRenderer(canvas);
  let audioStarted = false;
  const ensureAudioStarted = () => {
    synth.unlock();
    if (!audioStarted && synth.ctx) {
      audioStarted = true;
      if (engine.mode === 'TITLE' || engine.mode === 'CHAR_SELECT') {
        music.play('title');
      }
    }
  };
  const input = new InputManager(ensureAudioStarted);
  input.attach(window);

  // Restore saved arcade high score
  try {
    const saved = Number(localStorage.getItem(HIGHSCORE_KEY) || '0');
    if (Number.isFinite(saved) && saved > 0) engine.highScore = saved;
  } catch {
    // ignore storage errors
  }

  // Remote player input buffer when hosting an online WebSocket room
  const remoteInputs = new Map<number, InputState>();

  // UI Elements
  const roomPill = document.getElementById('room-pill')!;
  const roomPillText = document.getElementById('room-pill-text')!;
  const netStatus = document.getElementById('net-status')!;
  const onlineModal = document.getElementById('online-modal')!;
  const helpModal = document.getElementById('help-modal')!;
  const feverModal = document.getElementById('fever-modal');
  const feverStatusLine = document.getElementById('fever-status-line');
  const feverFeedback = document.getElementById('fever-feedback');
  const selectFeverProvider = document.getElementById('select-fever-provider') as HTMLSelectElement | null;
  const inputFeverKey = document.getElementById('input-fever-key') as HTMLInputElement | null;
  const btnFeverAi = document.getElementById('btn-fever-ai');

  // On-Demand Live AI Scenario Fetcher for FEVER DREAM mode!
  let activeFeverReqSeq = 0;
  const requestOnDemandFeverStage = async (stageIndex: number): Promise<boolean> => {
    if (!engine.feverDream) return false;
    const reqId = ++activeFeverReqSeq;
    const st = engine.feverDream.stages[stageIndex];
    if (!st) return false;
    engine.feverAiStatus = 'generating';
    const leadChar = engine.fighters.find((f) => f.team === 'player')?.archetype || 'paul';
    const res = await fetchLiveFeverScenario({
      stageIndex,
      clock: st.clock,
      seed: engine.feverDream.seed,
      playerChar: leadChar,
      previousChoices: engine.egoAuditLog,
    });
    if (reqId !== activeFeverReqSeq || !engine.feverDream) return false;
    if (res.ok && res.scenario) {
      const modelLabel = res.model || res.provider || 'AI';
      engine.applyLiveFeverStage(stageIndex, res.scenario, modelLabel);
      if (btnFeverAi) btnFeverAi.classList.add('active');
      return true;
    }
    engine.feverAiStatus = 'fallback';
    return false;
  };
  engine.onFeverStageNeeded = (stageIndex: number) => {
    void requestOnDemandFeverStage(stageIndex);
  };

  const refreshFeverModalStatus = async () => {
    const saved = getSavedFeverKey();
    if (selectFeverProvider) selectFeverProvider.value = saved.provider;
    if (inputFeverKey) inputFeverKey.value = saved.apiKey;
    const srv = await checkFeverServerStatus();
    if (feverStatusLine) {
      if (srv.configured) {
        feverStatusLine.style.color = '#46ff8a';
        feverStatusLine.textContent = `LIVE SERVER MODEL READY: ${(srv.model || srv.provider || '').toUpperCase()} (auto-generates every Fever Dream stage!)`;
        btnFeverAi?.classList.add('active');
      } else if (saved.apiKey) {
        feverStatusLine.style.color = '#46ff8a';
        feverStatusLine.textContent = `PERSONAL ${saved.provider.toUpperCase()} KEY SAVED IN BROWSER — READY FOR ON-DEMAND GENERATION!`;
        btnFeverAi?.classList.add('active');
      } else {
        feverStatusLine.style.color = '#ffae34';
        feverStatusLine.textContent =
          'No server API key configured yet (using instant procedural fallback). Add GEMINI_API_KEY on Vercel or paste a personal key below!';
      }
    }
  };
  void refreshFeverModalStatus();

  btnFeverAi?.addEventListener('click', () => {
    feverModal?.classList.remove('hidden');
    if (feverFeedback) feverFeedback.textContent = '';
    void refreshFeverModalStatus();
  });
  document.getElementById('btn-close-fever')?.addEventListener('click', () => {
    feverModal?.classList.add('hidden');
    canvas.focus();
  });
  document.getElementById('btn-fever-save')?.addEventListener('click', () => {
    const prov = (selectFeverProvider?.value || 'gemini') as FeverAiProvider;
    const key = inputFeverKey?.value || '';
    saveFeverKey(prov, key);
    if (feverFeedback) {
      feverFeedback.style.color = '#46ff8a';
      feverFeedback.textContent = key.trim()
        ? `Saved ${prov.toUpperCase()} key locally in browser.`
        : 'Cleared personal browser key.';
    }
    void refreshFeverModalStatus();
  });
  document.getElementById('btn-fever-generate')?.addEventListener('click', async () => {
    ensureAudioStarted();
    const prov = (selectFeverProvider?.value || 'gemini') as FeverAiProvider;
    const key = inputFeverKey?.value || '';
    if (key.trim()) saveFeverKey(prov, key);
    if (feverFeedback) {
      feverFeedback.style.color = '#2cf2ff';
      feverFeedback.textContent = 'Generating fresh on-demand Fever Dream scenario...';
    }
    if (!engine.feverDream) {
      engine.setDifficulty('fever_dream');
      engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 0, true);
    }
    const ok = await requestOnDemandFeverStage(engine.stageIndex);
    if (feverFeedback) {
      if (ok) {
        feverFeedback.style.color = '#46ff8a';
        feverFeedback.textContent = `LIVE SCENARIO LOADED (${engine.feverAiModel.toUpperCase()})!`;
        setTimeout(() => {
          feverModal?.classList.add('hidden');
          canvas.focus();
        }, 650);
      } else {
        feverFeedback.style.color = '#ff5e84';
        feverFeedback.textContent = 'No API key configured or model unreachable — running instant procedural Fever Dream fallback.';
      }
    }
  });
  const lobbyBox = document.getElementById('lobby-box')!;
  const lobbyCodeEl = document.getElementById('lobby-code')!;
  const lobbyPingEl = document.getElementById('lobby-ping')!;
  const lobbyPlayersEl = document.getElementById('lobby-players')!;
  const btnLobbyStart = document.getElementById('btn-lobby-start')!;
  const onlineError = document.getElementById('online-error')!;
  const inputName = document.getElementById('input-player-name') as HTMLInputElement;
  const inputRoomCode = document.getElementById('input-room-code') as HTMLInputElement;

  const getInviteUrl = (code: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    return url.toString();
  };

  const copyInviteLink = async (code: string | null) => {
    if (!code) return;
    const link = getInviteUrl(code);
    try {
      await navigator.clipboard.writeText(link);
      onlineError.style.color = '#46ff8a';
      onlineError.textContent = `COPIED INVITE LINK: ${link}`;
    } catch {
      onlineError.style.color = '#ffae34';
      onlineError.textContent = `SHARE THIS LINK: ${link}`;
    }
  };

  const mp = new MultiplayerClient({
    onStatusChange(status) {
      netStatus.textContent = status;
    },
    onRoomState(code, players, isHost, started) {
      onlineError.textContent = '';
      roomPill.classList.remove('hidden');
      roomPillText.textContent = `ROOM ${code} (${players.length}/4)`;
      lobbyBox.classList.remove('hidden');
      lobbyCodeEl.textContent = code;
      btnLobbyStart.classList.toggle('hidden', !isHost || started);

      lobbyPlayersEl.innerHTML = players
        .map(
          (p) => `
          <div class="lobby-player ${p.ready ? 'ready' : ''}">
            <span>P${p.slot + 1} ${p.name}${p.isHost ? ' ★' : ''}</span>
            <span>${p.charId.toUpperCase()} · ${p.ready ? 'READY' : 'WAIT'}</span>
          </div>`
        )
        .join('');

      // If game already running and host receives mid-game drop-in, spawn them!
      if (started && isHost && mp.inOnlineGame) {
        for (const p of players) {
          engine.dropInPlayer(p.slot, p.charId, p.name);
        }
      }
    },
    onGameStarted(stageIndex) {
      onlineModal.classList.add('hidden');
      canvas.focus();
      if (mp.isHost) {
        const slots = mp.players.map((p) => ({ slot: p.slot, charId: p.charId, name: p.name }));
        engine.startNewCampaign(slots, stageIndex, false);
      }
    },
    onRemoteInput(slot, mask, pressed) {
      const prev = remoteInputs.get(slot);
      remoteInputs.set(slot, {
        mask,
        pressed: (prev?.pressed ?? 0) | pressed,
      });
    },
    onEgoVote(slot, optionIndex) {
      engine.registerEgoVote(slot, optionIndex);
    },
    onSnapshot(snap) {
      if (!mp.isHost) {
        engine.applyRemoteSnapshot(snap);
      }
    },
    onEvents(events) {
      if (!mp.isHost) {
        handleEngineEvents(events);
      }
    },
    onError(msg) {
      onlineError.style.color = '#ff6b8b';
      onlineError.textContent = msg;
    },
    onPing(ms) {
      lobbyPingEl.textContent = `PING: ${ms}ms`;
    },
  });

  mp.connect();

  // Auto-open Online Join if loaded with ?room=XXXX shareable URL!
  const urlRoom = new URLSearchParams(window.location.search).get('room');
  if (urlRoom) {
    inputRoomCode.value = urlRoom.toUpperCase().slice(0, 4);
    inputName.value = `SOHO${Math.floor(10 + Math.random() * 89)}`;
    onlineModal.classList.remove('hidden');
    window.setTimeout(() => {
      mp.joinRoom(inputRoomCode.value, inputName.value || 'KIKI', 'kiki');
    }, 350);
  }

  let jukeboxOialLocked = false;

  function handleEngineEvents(events: NetGameEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'sfx' && ev.sfx) {
        synth.playSfx(ev.sfx);
      } else if (ev.type === 'music' && ev.music) {
        if (!jukeboxOialLocked) {
          music.play(ev.music);
        }
      } else if (ev.type === 'flash' && ev.color) {
        engine.screenFlashColor = ev.color;
        engine.screenFlashAlpha = ev.intensity ?? 0.6;
      } else if (ev.type === 'bubble' && ev.text === 'OPEN_ONLINE_MODAL') {
        onlineModal.classList.remove('hidden');
      }
    }
  }

  // Cabinet Toolbar Event Wiring
  document.getElementById('btn-online')?.addEventListener('click', () => {
    synth.unlock();
    onlineModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-online')?.addEventListener('click', () => {
    onlineModal.classList.add('hidden');
    canvas.focus();
  });
  document.getElementById('btn-help')?.addEventListener('click', () => {
    helpModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-help')?.addEventListener('click', () => {
    helpModal.classList.add('hidden');
    canvas.focus();
  });

  document.getElementById('btn-host-room')?.addEventListener('click', () => {
    synth.unlock();
    mp.hostRoom(inputName.value || 'PAUL', 'paul');
  });
  document.getElementById('btn-join-room')?.addEventListener('click', () => {
    synth.unlock();
    if (!inputRoomCode.value.trim()) {
      onlineError.textContent = 'Enter a 4-letter Room Code first!';
      return;
    }
    mp.joinRoom(inputRoomCode.value, inputName.value || 'KIKI', 'kiki');
  });
  document.getElementById('btn-lobby-copy')?.addEventListener('click', () => copyInviteLink(mp.roomCode));
  document.getElementById('btn-copy-link')?.addEventListener('click', () => copyInviteLink(mp.roomCode));
  document.getElementById('btn-lobby-ready')?.addEventListener('click', () => mp.toggleReady());
  document.getElementById('btn-lobby-start')?.addEventListener('click', () => mp.startGame(0));
  document.getElementById('btn-lobby-leave')?.addEventListener('click', () => {
    mp.leaveRoom();
    lobbyBox.classList.add('hidden');
    roomPill.classList.add('hidden');
  });

  document.querySelectorAll<HTMLButtonElement>('.char-pick').forEach((btn) => {
    btn.addEventListener('click', () => {
      const charId = btn.dataset.char as PlayableId;
      document.querySelectorAll('.char-pick').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      mp.selectCharacter(charId);
    });
  });

  document.getElementById('btn-local-2p')?.addEventListener('click', () => {
    synth.unlock();
    input.setLocalP2Enabled(true);
    if (engine.mode === 'PLAYING' || engine.mode === 'FINALE') {
      engine.dropInPlayer(1, 'kiki', 'KIKI (P2)');
    }
    canvas.focus();
  });

  document.getElementById('btn-coin')?.addEventListener('click', () => {
    synth.unlock();
    engine.insertCoin();
    canvas.focus();
  });

  const btnCrt = document.getElementById('btn-crt')!;
  btnCrt.addEventListener('click', () => {
    const on = document.body.classList.toggle('crt-on');
    btnCrt.classList.toggle('active', on);
    btnCrt.textContent = `CRT: ${on ? 'ON' : 'OFF'}`;
  });

  const btnBezel = document.getElementById('btn-bezel')!;
  btnBezel.addEventListener('click', () => {
    const on = document.body.classList.toggle('cabinet-on');
    btnBezel.classList.toggle('active', on);
    btnBezel.textContent = `BEZEL: ${on ? 'ON' : 'OFF'}`;
  });

  const btnMusic = document.getElementById('btn-music')!;
  btnMusic.addEventListener('click', () => {
    synth.unlock();
    const next = !synth.musicEnabled;
    synth.setMusicEnabled(next);
    btnMusic.classList.toggle('active', next);
    btnMusic.textContent = `MUSIC: ${next ? 'ON' : 'OFF'}`;
  });

  const btnOial = document.getElementById('btn-oial');
  btnOial?.addEventListener('click', () => {
    ensureAudioStarted();
    jukeboxOialLocked = !jukeboxOialLocked;
    btnOial.classList.toggle('active', jukeboxOialLocked);
    if (jukeboxOialLocked) {
      synth.setMusicEnabled(true);
      btnMusic.classList.add('active');
      btnMusic.textContent = 'MUSIC: ON';
      music.play('once_in_a_lifetime');
      btnOial.textContent = '♪ PLAYING: ONCE IN A LIFETIME';
      if (engine.mode === 'PLAYING' && engine.fighters[0]) {
        engine.bubbles.push({
          id: `oial_${engine.tick}`,
          x: engine.fighters[0].x,
          y: engine.fighters[0].y - 78,
          text: 'HOW DID I GET HERE?! SAME AS IT EVER WAS!!',
          timer: 95,
          maxTimer: 95,
          color: '#ffe55c',
        });
      }
    } else {
      btnOial.textContent = '♪ ONCE IN A LIFETIME';
      music.play(engine.mode === 'PLAYING' ? engine.currentStage.musicTrack : 'title');
    }
    canvas.focus();
  });

  const btnSfx = document.getElementById('btn-sfx')!;
  btnSfx.addEventListener('click', () => {
    synth.unlock();
    const next = !synth.sfxEnabled;
    synth.setSfxEnabled(next);
    btnSfx.classList.toggle('active', next);
    btnSfx.textContent = `SFX: ${next ? 'ON' : 'OFF'}`;
  });

  const inputVol = document.getElementById('input-volume') as HTMLInputElement | null;
  inputVol?.addEventListener('input', () => {
    ensureAudioStarted();
    synth.setMasterVolume(Number(inputVol.value) / 100);
  });

  // Mobile / Touch Virtual Gamepad + Utility Pills
  const touchHandle = initTouchControls(input, ensureAudioStarted, () => {
    if (engine.mode === 'PLAYING' || engine.mode === 'FINALE') {
      engine.paused = !engine.paused;
    }
  });

  const btnTouchToggle = document.getElementById('btn-touch-toggle');
  const syncTouchBtn = () => {
    if (!btnTouchToggle) return;
    const on = touchHandle.isVisible();
    btnTouchToggle.classList.toggle('active', on);
    btnTouchToggle.textContent = on ? 'TOUCH: ON' : 'TOUCH';
  };
  syncTouchBtn();
  btnTouchToggle?.addEventListener('click', () => {
    touchHandle.setVisible(!touchHandle.isVisible());
    syncTouchBtn();
  });

  document.getElementById('btn-touch-online')?.addEventListener('click', () => {
    ensureAudioStarted();
    onlineModal.classList.remove('hidden');
  });

  const btnTouchMute = document.getElementById('btn-touch-mute');
  btnTouchMute?.addEventListener('click', () => {
    ensureAudioStarted();
    const next = !(synth.musicEnabled || synth.sfxEnabled);
    synth.setMusicEnabled(next);
    synth.setSfxEnabled(next);
    btnMusic.classList.toggle('active', next);
    btnMusic.textContent = `MUSIC: ${next ? 'ON' : 'OFF'}`;
    btnSfx.classList.toggle('active', next);
    btnSfx.textContent = `SFX: ${next ? 'ON' : 'OFF'}`;
    if (btnTouchMute) btnTouchMute.textContent = next ? 'AUDIO' : 'MUTED';
  });

  document.getElementById('btn-fs')?.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // Pause & quick canvas focus
  window.addEventListener('keydown', (e) => {
    const activeTag = (document.activeElement?.tagName || '').toUpperCase();
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!onlineModal.classList.contains('hidden')) {
        onlineModal.classList.add('hidden');
      } else if (!helpModal.classList.contains('hidden')) {
        helpModal.classList.add('hidden');
      } else if (engine.mode === 'PLAYING' || engine.mode === 'FINALE') {
        engine.paused = !engine.paused;
      }
    }
  });

  canvas.addEventListener('click', (e) => {
    ensureAudioStarted();
    canvas.focus();

    // Direct mouse click support for web menus, cutscenes, Ego choices, Prologue & Shops!
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const cy = ((e.clientY - rect.top) / rect.height) * VIEW_H;

    if (engine.mode === 'TITLE') {
      if (cx >= 122 && cx <= 518 && cy >= 150 && cy <= 244) {
        const idx = Math.max(0, Math.min(3, Math.floor((cy - 154) / 22)));
        engine.titleCursor = idx;
        if (idx === 1) {
          // Clicking left half of difficulty row goes backward, right half goes forward!
          engine.cycleDifficulty(cx < 320 ? -1 : 1);
          return;
        }
      }
      input.injectPress(0, BTN_START);
    } else if (engine.mode === 'CHAR_SELECT') {
      const order: PlayableId[] = ['paul', 'kiki', 'horst', 'pepe'];
      if (cy >= 68 && cy <= 296) {
        const idx = Math.max(0, Math.min(3, Math.floor((cx - 34) / 148)));
        engine.charSelectCursor = order[idx];
        input.injectPress(0, BTN_START);
      }
    } else if (engine.mode === 'PROLOGUE_TYPING') {
      if (!engine.prologuePicked && cy >= 130 && cy <= 290) {
        engine.prologueChoiceIndex = Math.max(0, Math.min(2, Math.floor((cy - 132) / 54)));
      }
      input.injectPress(0, BTN_ATTACK);
    } else if (engine.mode === 'EGO_CHOICE') {
      if (engine.egoResolvedOption === null) {
        // Direct tap/click hitboxes for the 2x2 Until Dawn cinema decision cards!
        if (cy >= 34 && cy <= 106) {
          engine.egoCursor = cx < 320 ? 0 : 1;
        } else if (cy >= 192 && cy <= 268) {
          engine.egoCursor = cx < 320 ? 2 : 3;
        }
      }
      input.injectPress(0, BTN_ATTACK);
    } else if (engine.mode === 'SHOP') {
      if (cy >= 96 && cy <= 286) {
        engine.shopCursor = Math.max(0, Math.min(4, Math.floor((cy - 96) / 38)));
        input.injectPress(0, BTN_ATTACK);
      }
    } else if (
      engine.mode === 'CUTSCENE' ||
      engine.mode === 'STAGE_CLEAR' ||
      engine.mode === 'CONTINUE' ||
      engine.mode === 'GAME_OVER' ||
      engine.mode === 'ENDING' ||
      (engine.mode === 'FINALE' && engine.finale?.seated)
    ) {
      input.injectPress(0, BTN_ATTACK);
    }
  });

  // Expose debug/inspection handle on window for effortless testing & verification!
  (window as unknown as { __AFTER_HOURS__: unknown }).__AFTER_HOURS__ = {
    engine,
    mp,
    renderer,
    music,
    synth,
    jumpToStage: (idx: number) => engine.startNewCampaign([{ slot: 0, charId: 'paul' }], idx, true),
    jumpToFinale: () => {
      engine.startNewCampaign([{ slot: 0, charId: 'paul' }], 5, true);
      engine.startFinaleStage(false);
    },
    openShop: (id: string) => engine.openShop(id),
    openEgo: (id: string) => engine.startEgoEncounter(id),
    auditAudioOffline: async () => {
      const results: Record<string, { rms: number; peak: number; hasNaN: boolean; stereoDiff: number }> = {};
      for (const trackName of Object.keys(STUDIO_TRACKS)) {
        const offline = new OfflineAudioContext(2, 44100 * 2, 44100);
        const bus = new AudioEffectsBus(offline);
        const inst = new StudioInstruments(bus);
        renderOfflineTrackSample(trackName, bus, inst, 1);
        const buf = await offline.startRendering();
        const L = buf.getChannelData(0);
        const R = buf.getChannelData(1);
        let sumSq = 0;
        let peak = 0;
        let hasNaN = false;
        let diffSum = 0;
        for (let i = 0; i < L.length; i++) {
          const l = L[i];
          const r = R[i];
          if (!Number.isFinite(l) || !Number.isFinite(r)) hasNaN = true;
          sumSq += (l * l + r * r) * 0.5;
          peak = Math.max(peak, Math.abs(l), Math.abs(r));
          diffSum += Math.abs(l - r);
        }
        results[`track:${trackName}`] = {
          rms: +(Math.sqrt(sumSq / L.length)).toFixed(4),
          peak: +peak.toFixed(4),
          hasNaN,
          stereoDiff: +(diffSum / L.length).toFixed(5),
        };
      }
      for (const sfxName of ['hit_heavy', 'typewriter', 'gunshot', 'cab_horn', 'clippers', 'plaster_shatter', 'coin', 'softee_bell']) {
        const offline = new OfflineAudioContext(2, 44100, 44100);
        const bus = new AudioEffectsBus(offline);
        const inst = new StudioInstruments(bus);
        playFoleyOnBus(bus, inst, sfxName, 0.02);
        const buf = await offline.startRendering();
        const L = buf.getChannelData(0);
        const R = buf.getChannelData(1);
        let sumSq = 0;
        let peak = 0;
        let hasNaN = false;
        let diffSum = 0;
        for (let i = 0; i < L.length; i++) {
          const l = L[i];
          const r = R[i];
          if (!Number.isFinite(l) || !Number.isFinite(r)) hasNaN = true;
          sumSq += (l * l + r * r) * 0.5;
          peak = Math.max(peak, Math.abs(l), Math.abs(r));
          diffSum += Math.abs(l - r);
        }
        results[`sfx:${sfxName}`] = {
          rms: +(Math.sqrt(sumSq / L.length)).toFixed(4),
          peak: +peak.toFixed(4),
          hasNaN,
          stereoDiff: +(diffSum / L.length).toFixed(5),
        };
      }
      return { totalSfx: ALL_SFX_NAMES.length, results };
    },
  };

  // Fixed 60Hz Game Loop + rAF Render
  let lastTs = performance.now();
  let accumulator = 0;
  let lastSavedHigh = engine.highScore;

  function frame(now: number): void {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    accumulator += dt;

    while (accumulator >= FIXED_DT) {
      accumulator -= FIXED_DT;

      const p1In = input.sample(0);
      const p2In = input.sample(1);

      if (mp.inOnlineGame && !mp.isHost) {
        // Guest client streams its local input to the Room Host at 60Hz!
        mp.sendInput(p1In.mask, p1In.pressed);
        engine.tick++;
      } else {
        const inputs = new Map<number, InputState>();
        inputs.set(0, p1In);

        // Local P2 drop-in when not in online mode
        if (!mp.inOnlineGame) {
          if (input.isLocalP2Enabled() || p2In.mask !== 0) {
            inputs.set(1, p2In);
            if ((p2In.pressed & BTN_START) && (engine.mode === 'PLAYING' || engine.mode === 'FINALE')) {
              engine.dropInPlayer(1, 'kiki', 'KIKI (P2)');
            }
          }
        } else {
          // Merge online remote players' streamed inputs!
          for (const [slot, rIn] of remoteInputs.entries()) {
            inputs.set(slot, { mask: rIn.mask, pressed: rIn.pressed });
            rIn.pressed = 0; // consume edge bits
          }
        }

        engine.step(inputs);
        const events = engine.consumeEvents();
        handleEngineEvents(events);

        // Ambient rain synthesizer follows active stage rain intensity!
        const rainLevel = engine.mode === 'PLAYING' ? engine.currentStage.rainIntensity : engine.mode === 'TITLE' ? 0.55 : 0;
        synth.setRainAmbience(rainLevel);

        // Adaptive Music Director: breathes dynamically with gameplay state, wave locks, bosses, dialogue & pause!
        const hasBoss = engine.fighters.some((f) => f.team === 'enemy' && f.isBoss && f.state !== 'ko');
        const musicIntensity =
          engine.mode === 'PLAYING'
            ? hasBoss
              ? 'boss'
              : engine.locked
              ? 'combat'
              : 'explore'
            : engine.mode === 'FINALE' && engine.finale?.phase === 'van_escape'
            ? 'combat'
            : 'ambient';
        music.setIntensity(musicIntensity, engine.paused);

        if (mp.inOnlineGame && mp.isHost) {
          if (events.length > 0) mp.sendEvents(events);
          // Broadcast crisp snapshot at 30Hz (every 2nd tick) for silky low-bandwidth online play!
          if (engine.tick % 2 === 0) {
            mp.sendSnapshot(engine.exportSnapshot());
          }
        }

        if (engine.highScore > lastSavedHigh) {
          lastSavedHigh = engine.highScore;
          try {
            localStorage.setItem(HIGHSCORE_KEY, String(lastSavedHigh));
          } catch {
            // ignore
          }
        }
      }
    }

    renderer.render(engine);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootstrap();
