import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { attachMultiplayerWebSocketServer } from './server/multiplayer';

function afterHoursMultiplayerPlugin(): Plugin {
  return {
    name: 'after-hours-multiplayer-ws',
    configureServer(server) {
      if (server.httpServer) {
        attachMultiplayerWebSocketServer(server.httpServer);
      }
    },
  };
}

export default defineConfig({
  plugins: [afterHoursMultiplayerPlugin()],
  server: {
    host: true,
    port: 5173,
  },
});
