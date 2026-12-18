import { defineConfig } from 'vite';
import { attachRoomServer } from './server/roomServer.js';

function ananMultiplayerPlugin() {
  return {
    name: 'anan-multiplayer-ws',
    configureServer(server) {
      attachRoomServer(server.httpServer);
    },
    configurePreviewServer(server) {
      attachRoomServer(server.httpServer);
    }
  };
}

export default defineConfig({
  publicDir: 'public',
  plugins: [ananMultiplayerPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true
  },
  preview: {
    host: '0.0.0.0',
    port: 4173
  }
});
