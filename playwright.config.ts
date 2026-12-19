import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./apps/web/e2e', outputDir:'test-results', reporter:'list', workers:1,
 use:{baseURL:'http://127.0.0.1:4173',headless:true,launchOptions:process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}},
 webServer:[
  {command:'node apps/api/dist/main.js',url:'http://127.0.0.1:3000/api/v1/health/live',reuseExistingServer:false,timeout:30000,env:{API_PORT:'3000'}},
  {command:'npm exec -w @slotshare/web -- vite preview --host 127.0.0.1',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:30000}
 ]
});
