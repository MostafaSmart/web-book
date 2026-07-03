import { writeFile } from 'node:fs/promises';
import { createFirebaseConfig, loadEnvFile } from './scripts/env-utils.mjs';

const OUTPUT_PATH = new URL('./src/environments/firebase.generated.ts', import.meta.url);

generateFirebaseConfig().catch((error) => {
  console.error('Failed to generate Firebase environment file.', error);
  process.exitCode = 1;
});

async function generateFirebaseConfig() {
  const env = await loadEnvFile();
  const firebaseConfig = createFirebaseConfig(env);
  const fileContent = `export const firebaseConfig = ${JSON.stringify(firebaseConfig, null, 2)} as const;\n`;
  await writeFile(OUTPUT_PATH, fileContent, 'utf8');
  console.log('Generated src/environments/firebase.generated.ts from .env');
}
