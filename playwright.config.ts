import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',
 workers:process.env.CI?1:undefined,
 expect:{timeout:15000},
 use:{baseURL:'http://127.0.0.1:4173',browserName:'chromium',launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
 webServer:[
 {command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:30000},
 {command:'npm run server',url:'http://127.0.0.1:2567/health',reuseExistingServer:!process.env.CI,timeout:30000}
 ]
});
