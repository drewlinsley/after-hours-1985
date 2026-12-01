import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { attachMultiplayerWebSocketServer, type MultiplayerServerHandle } from '../server/multiplayer';
import type { ServerToClientMessage } from '../src/net/protocol';

function waitForMessage(
  ws: WebSocket,
  predicate: (msg: ServerToClientMessage) => boolean,
  timeoutMs = 3000
): Promise<ServerToClientMessage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMsg);
      reject(new Error('Timed out waiting for WebSocket message'));
    }, timeoutMs);

    const onMsg = (raw: WebSocket.RawData) => {
      const msg = JSON.parse(raw.toString()) as ServerToClientMessage;
      if (predicate(msg)) {
        clearTimeout(timer);
        ws.off('message', onMsg);
        resolve(msg);
      }
    };
    ws.on('message', onMsg);
  });
}

function connectClient(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

describe('Integrated WebSocket Online Multiplayer Room Server', () => {
  let server: http.Server;
  let mpHandle: MultiplayerServerHandle;
  let wsUrl = '';

  beforeAll(async () => {
    server = http.createServer();
    mpHandle = attachMultiplayerWebSocketServer(server, '/ws');
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Failed to bind ephemeral port');
    wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  });

  afterAll(async () => {
    await mpHandle.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('hosts a room, joins a 2nd browser client by code, relays 60Hz inputs to host and snapshots to guest', async () => {
    const hostWs = await connectClient(wsUrl);
    const guestWs = await connectClient(wsUrl);

    // 1. Host creates room
    const hostJoinedPromise = waitForMessage(hostWs, (m) => m.t === 'joined');
    hostWs.send(JSON.stringify({ t: 'create_room', name: 'PAUL', charId: 'paul' }));
    const hostJoined = (await hostJoinedPromise) as Extract<ServerToClientMessage, { t: 'joined' }>;
    expect(hostJoined.isHost).toBe(true);
    expect(hostJoined.code).toHaveLength(4);

    // 2. Guest joins by room code
    const guestJoinedPromise = waitForMessage(guestWs, (m) => m.t === 'joined');
    const hostSeesGuestPromise = waitForMessage(
      hostWs,
      (m) => m.t === 'room_state' && m.players.length === 2
    );
    guestWs.send(JSON.stringify({ t: 'join_room', code: hostJoined.code, name: 'KIKI', charId: 'kiki' }));

    const guestJoined = (await guestJoinedPromise) as Extract<ServerToClientMessage, { t: 'joined' }>;
    expect(guestJoined.isHost).toBe(false);
    expect(guestJoined.slot).toBe(1);

    const roomState = (await hostSeesGuestPromise) as Extract<ServerToClientMessage, { t: 'room_state' }>;
    expect(roomState.players.map((p) => p.charId)).toEqual(['paul', 'kiki']);

    // 3. Host starts game -> both receive game_started
    const guestStartPromise = waitForMessage(guestWs, (m) => m.t === 'game_started');
    hostWs.send(JSON.stringify({ t: 'start_game', stageIndex: 0 }));
    await guestStartPromise;

    // 4. Guest streams input bitmask -> Host receives remote_input for slot 1
    const hostInputPromise = waitForMessage(hostWs, (m) => m.t === 'remote_input');
    guestWs.send(JSON.stringify({ t: 'input', seq: 1, mask: 18, pressed: 16 }));
    const relayedIn = (await hostInputPromise) as Extract<ServerToClientMessage, { t: 'remote_input' }>;
    expect(relayedIn.slot).toBe(1);
    expect(relayedIn.mask).toBe(18);
    expect(relayedIn.pressed).toBe(16);

    // 5. Host broadcasts snapshot -> Guest receives snapshot
    const guestSnapPromise = waitForMessage(guestWs, (m) => m.t === 'snapshot');
    hostWs.send(
      JSON.stringify({
        t: 'snapshot',
        data: { tick: 42, mode: 'PLAYING', stageIndex: 0, score: 1500 },
      })
    );
    const relayedSnap = (await guestSnapPromise) as Extract<ServerToClientMessage, { t: 'snapshot' }>;
    expect(relayedSnap.data.tick).toBe(42);
    expect(relayedSnap.data.score).toBe(1500);

    hostWs.close();
    guestWs.close();
  });
});
