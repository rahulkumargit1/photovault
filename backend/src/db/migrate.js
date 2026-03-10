const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function migrate() {
  console.log('🗄️  Running database migrations...\n');

  const migrationsDir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf-8');
    
    console.log(`  → Executing ${file}...`);
    try {
      await pool.query(sql);
      console.log(`    ✓ ${file} applied successfully`);
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log(`    ⊘ ${file} already applied (skipped)`);
      } else {
        console.error(`    ✗ ${file} failed:`, err.message);
        process.exit(1);
      }
    }
  }

  console.log('\n✅ All migrations complete.');
  await pool.end();
  process.exit(0);
}

migrate();
