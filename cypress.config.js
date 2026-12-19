import { defineConfig } from 'cypress';
import fs from 'node:fs';
import path from 'node:path';

// Gemini anahtarı .env'den okunur; depoya girmez, videoda maskelidir.
const env = fs.existsSync('.env')
  ? Object.fromEntries(fs.readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
  : {};

export default defineConfig({
  video: true,
  videoCompression: 28,
  viewportWidth: 1280,
  viewportHeight: 720,
  defaultCommandTimeout: 30000,
  includeShadowDom: true,
  env: { GEMINI_KEY: process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '' },
  e2e: {
    baseUrl: 'http://localhost:4321',
    supportFile: false,
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, launchOptions) => {
        launchOptions.extensions.push(path.resolve('extension'));
        return launchOptions;
      });
    },
  },
});
