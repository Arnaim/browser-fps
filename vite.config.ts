import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({base:'./',build:{rollupOptions:{input:{training:resolve(process.cwd(),'index.html'),online:resolve(process.cwd(),'online.html'),assetLab:resolve(process.cwd(),'asset-lab.html')}}}});
