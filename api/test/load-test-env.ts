import * as dotenv from 'dotenv';
import * as path from 'path';

const envPath = path.resolve(process.cwd(), '.env.test');

const result = dotenv.config({
  path: envPath,
  override: true,
});

if (result.error) {
  throw new Error(
    `Failed to load E2E environment file: ${result.error.message}`,
  );
}

console.log('E2E test environment loaded from:', envPath);