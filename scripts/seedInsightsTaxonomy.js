import { createDb } from '../src/db/index.js';
import { closeDb } from '../src/db/index.js';
import { seedInsightsTaxonomy } from '../src/db/seedInsightsTaxonomy.js';

const db = createDb();
seedInsightsTaxonomy(db);
db.close();
closeDb();

console.log('Insights taxonomy seeded');
