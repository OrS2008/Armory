import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'url';

export default defineConfig({
  test: { include: ['test/**/*.test.ts'] },
  resolve: { alias: { 'cloudflare:sockets': fileURLToPath(new URL('./test/stubs/cloudflare-sockets.ts', import.meta.url)) } },
});
