import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { db } from './db';

await migrate(db, { migrationsFolder: './migrations' });
console.log('Migrations complete');
process.exit(0);
