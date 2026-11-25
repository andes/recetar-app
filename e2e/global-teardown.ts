import { resetE2eDatabase } from './support/reset-database';

export default async function globalTeardown(): Promise<void> {
    await resetE2eDatabase();
}
