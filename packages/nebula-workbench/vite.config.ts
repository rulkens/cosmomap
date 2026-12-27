/**
 * The nebula workbench's Vite dev server: its own port and root, the repo's `public/`, and the dev
 * endpoint that reads and writes `data/nebulae/`. Local only, so there is no build.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { DEV_PORTS } from '../../tools/utils/io/devPorts.ts';
import { weslStaticPlugin } from '../../tools/utils/vite/weslStaticPlugin.ts';
import { nebulaPlugin } from './plugin/nebulaPlugin.ts';

export default defineConfig({
  root: resolve(import.meta.dirname),
  publicDir: resolve(import.meta.dirname, '../../public'),
  envDir: resolve(import.meta.dirname, '../../'),
  server: { port: DEV_PORTS.nebulaWorkbench },
  plugins: [
    // Passed explicitly: the plugin otherwise reads the cwd's toml, which is the app's.
    weslStaticPlugin({ weslToml: resolve(import.meta.dirname, 'wesl.toml') }),
    react(),
    nebulaPlugin(),
  ],
});
