import { exec } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

export function resolveApiDir(): string {
    const configured = process.env.E2E_API_DIR;
    if (configured) {
        return path.resolve(process.cwd(), configured);
    }
    return path.resolve(__dirname, '..', '..', '..', 'recetar-api');
}

export async function resetE2eDatabase(): Promise<void> {
    const apiDir = resolveApiDir();

    try {
        const result = await execAsync('npm run reset:e2e', {
            cwd: apiDir,
            env: process.env,
            timeout: 180_000,
            maxBuffer: 10 * 1024 * 1024,
            encoding: 'utf8',
        });

        if (result.stdout) {
            process.stdout.write(result.stdout);
        }
        if (result.stderr) {
            process.stderr.write(result.stderr);
        }
    } catch (error) {
        const details = error as Error & { stdout?: string; stderr?: string };
        if (details.stdout) {
            process.stdout.write(details.stdout);
        }
        if (details.stderr) {
            process.stderr.write(details.stderr);
        }
        throw new Error(
            `[E2E] No se pudo resetear la base E2E en "${apiDir}": ${details.message}`,
        );
    }
}
