#!/usr/bin/env node
import db from '../src/db/db.js';
import { v4 as uuidv4 } from 'uuid';

async function run() {
  const rows = [
    { id: uuidv4(), match_pattern: 'beef', replace_with: 'paneer', region: 'indian', unit_aware: false, notes: 'Protein substitution for cultural fit' },
    { id: uuidv4(), match_pattern: 'butter', replace_with: 'ghee', region: 'indian', unit_aware: false, notes: 'Prefer ghee for regional taste' },
    { id: uuidv4(), match_pattern: 'butter', replace_with: 'olive oil', region: 'mediterranean', unit_aware: false, notes: 'Mediterranean swap' },
  ];
  for (const r of rows) {
    try {
      await db.execute(`INSERT INTO ingredient_substitutions (id, match_pattern, replace_with, region, unit_aware, notes, created_at) VALUES ($1,$2,$3,$4,$5,$6,now())`, [r.id, r.match_pattern, r.replace_with, r.region, r.unit_aware, r.notes]);
      console.log('Inserted', r.id);
    } catch (err) {
      console.error('Failed to insert', r.id, err.message);
    }
  }
  process.exit(0);
}

run().catch(e => { console.error(e); process.exit(1); });
