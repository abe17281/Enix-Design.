import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) console.warn('Missing Supabase build variables: set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in Vercel.');
else {
  if (key.startsWith('sb_secret_') || key.includes('service_role')) throw new Error('A private Supabase key cannot be exposed to the browser. Use the publishable key.');
  await mkdir('public', { recursive: true });
  await writeFile('public/config.js', `window.ENIX_SUPABASE_CONFIG = ${JSON.stringify({url, publishableKey:key})};\n`);
}
