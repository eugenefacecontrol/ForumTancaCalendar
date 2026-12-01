import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./tests',timeout:30000,fullyParallel:true,reporter:'list',use:{trace:'retain-on-failure'},projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'webkit-mobile',use:{...devices['iPhone 13'],defaultBrowserType:'webkit'}}]});
