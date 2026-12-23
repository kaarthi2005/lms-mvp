import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/e2e',workers:1,use:{baseURL:process.env.LMS_TEST_ORIGIN??'http://localhost:3000',browserName:'chromium'},reporter:'list'});
