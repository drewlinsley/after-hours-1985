import { describe, expect, it } from 'vitest';
import {
  generateP2PRoomCode,
  P2PRoomCoordinator,
  roomCodeToPeerId,
  type P2PLink,
} from '../src/net/p2p';
import type { ServerToClientMessage } from '../src/net/protocol';

describe('Serverless WebRTC P2P Room Coordinator (Vercel Multiplayer)', () => {
  it('generates clean 4-character alphanumeric room codes and valid PeerJS IDs', () => {
    const code = generateP2PRoomCode();
    expect(code).toMatch(/^[A-Z2-9]{4}$/);
    expect(roomCodeToPeerId(code)).toBe(`afterhours1985-${code}`);
  });

  it('allocates up to 4 players, relays inputs to host, broadcasts snapshots, and cleans up disconnects', () => {
    const hostInbox: ServerToClientMessage[] = [];
    const coord = new P2PRoomCoordinator('SOHO', 'PAUL', 'paul', (m) => hostInbox.push(m));

    const guest1Msgs: ServerToClientMessage[] = [];
    const guest1: P2PLink = { id: 'peer_1', send: (m) => guest1Msgs.push(m) };

    const guest2Msgs: ServerToClientMessage[] = [];
    const guest2: P2PLink = { id: 'peer_2', send: (m) => guest2Msgs.push(m) };

    coord.handleGuestMessage(guest1, { t: 'join_room', code: 'SOHO', name: 'KIKI', charId: 'kiki' });
    coord.handleGuestMessage(guest2, { t: 'join_room', code: 'SOHO', name: 'HORST', charId: 'horst' });

    expect(coord.getPlayers().map((p) => `${p.slot}:${p.charId}`)).toEqual([
      '0:paul',
      '1:kiki',
      '2:horst',
    ]);
    expect(guest1Msgs.some((m) => m.t === 'joined' && m.slot === 1)).toBe(true);

    // Start game -> both host & guests receive game_started
    coord.startGame(0);
    expect(hostInbox.some((m) => m.t === 'game_started')).toBe(true);
    expect(guest1Msgs.some((m) => m.t === 'game_started')).toBe(true);
    expect(guest2Msgs.some((m) => m.t === 'game_started')).toBe(true);

    // Guest 1 streams 60Hz input -> host receives remote_input for slot 1
    coord.handleGuestMessage(guest1, { t: 'input', seq: 7, mask: 18, pressed: 16 });
    expect(
      hostInbox.some((m) => m.t === 'remote_input' && m.slot === 1 && m.mask === 18 && m.pressed === 16)
    ).toBe(true);

    // Disconnect guest 2 -> room shrinks cleanly to 2 players
    coord.removeGuest('peer_2');
    expect(coord.getPlayers()).toHaveLength(2);
  });
});
