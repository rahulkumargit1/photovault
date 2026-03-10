const path = require('path');
require(path.join(__dirname, '..', 'backend', 'node_modules', 'dotenv')).config({ path: path.join(__dirname, '..', 'backend', '.env') });
const bcrypt = require(path.join(__dirname, '..', 'backend', 'node_modules', 'bcryptjs'));
const pool = require('../backend/src/db/pool');

async function seed() {
  console.log('🌱 Seeding admin data...\n');

  try {
    // Create admin user
    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash('admin1234', salt);

    const userResult = await pool.query(
      `INSERT INTO users (email, password_hash, name, role) 
       VALUES ('admin@photovault.app', $1, 'Administrator', 'admin')
       ON CONFLICT (email) DO UPDATE SET name = 'Administrator', role = 'admin'
       RETURNING id`,
      [hash]
    );
    const userId = userResult.rows[0].id;
    console.log(`  ✓ Admin user created (id: ${userId})`);
    console.log(`    Email: admin@photovault.app`);
    console.log(`    Password: admin1234\n`);

    // Create sample albums
    const albums = ['Official Documents', 'Field Operations', 'Press & Media'];
    for (const name of albums) {
      await pool.query(
        `INSERT INTO albums (user_id, name, description) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [userId, name, `${name} collection`]
      );
    }
    console.log(`  ✓ ${albums.length} albums created\n`);

    console.log('✅ Seed data inserted successfully.');
    console.log('   Log in with: admin@photovault.app / admin1234\n');
  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

seed();
