import { createDb, closeDb } from '../src/db/index.js';
import { seedDummyInsights } from '../src/db/seedDummyInsights.js';

const db = createDb();
const result = seedDummyInsights(db);
db.close();
closeDb();

console.log(`Dummy insights seed complete: created=${result.created}, skipped=${result.skipped}`);
