const { seedDatabase } = require('./seed');
const { closeDb } = require('./db');

console.log('Resetting NEXORA Business Suite database to initial state...');
seedDatabase(true);
closeDb();
console.log('Database reset complete.');
