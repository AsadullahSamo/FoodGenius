import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the backend directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Script to delete all database tables for AffordableMeals
 * 
 * WARNING: This script will permanently delete ALL data in your database!
 * Use with extreme caution, preferably only in development environments.
 */

// List of all tables in the correct order for deletion (respecting foreign key constraints)
const TABLES_TO_DELETE = [
  'recipe_reviews',           // Has foreign keys to recipes and users
  'ingredient_substitutions', // Standalone table
  'ingredient_impacts',       // Standalone table
  'user_achievements',        // Has foreign key to users
  'nutrition_tracking',       // Has foreign key to users
  'social_shares',           // Has foreign keys to users, recipes, and meal_plans
  'meal_plans',              // Has foreign keys to users and recipes
  'recipes',                 // Has foreign key to users
  'users',                   // Referenced by many other tables
  'schema_migrations'        // Migration tracking table
];

async function confirmDeletion() {
  // In a real interactive environment, you might want to add readline for confirmation
  console.log('⚠️  WARNING: This will delete ALL tables and ALL data!');
  console.log('📋 Tables to be deleted:');
  TABLES_TO_DELETE.forEach((table, index) => {
    console.log(`   ${index + 1}. ${table}`);
  });
  console.log('\n🚨 This action cannot be undone!');
  
  // For safety, we'll require an environment variable to proceed
  if (process.env.ALLOW_TABLE_DELETION !== 'true') {
    console.log('\n❌ To run this script, set ALLOW_TABLE_DELETION=true in your environment');
    console.log('   Example: ALLOW_TABLE_DELETION=true node scripts/delete_all_tables.js');
    process.exit(1);
  }
}

async function deleteAllTables() {
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL environment variable is not set');
    process.exit(1);
  }

  const pool = new Pool({ 
    connectionString: process.env.DATABASE_URL,
    // Add some safety configurations
    max: 1, // Only allow 1 connection for this operation
  });

  const client = await pool.connect();
  
  try {
    await confirmDeletion();
    
    console.log('\n🗄️  Connected to database...');
    console.log('🔍 Checking existing tables...');
    
    // Check which tables actually exist
    const existingTablesResult = await client.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename;
    `);
    
    const existingTables = existingTablesResult.rows.map(row => row.tablename);
    console.log(`   Found ${existingTables.length} existing tables:`, existingTables);
    
    if (existingTables.length === 0) {
      console.log('✅ No tables found to delete.');
      return;
    }
    
    console.log('\n🗑️  Starting table deletion...');
    
    // Start transaction for safety
    await client.query('BEGIN');
    
    let deletedCount = 0;
    
    try {
      // First, drop tables with CASCADE to handle any remaining foreign key constraints
      for (const tableName of TABLES_TO_DELETE) {
        if (existingTables.includes(tableName)) {
          console.log(`   Deleting table: ${tableName}`);
          await client.query(`DROP TABLE IF EXISTS ${tableName} CASCADE`);
          deletedCount++;
        } else {
          console.log(`   Skipping (not found): ${tableName}`);
        }
      }
      
      // Check for any remaining tables that might not be in our list
      const remainingTablesResult = await client.query(`
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public'
        ORDER BY tablename;
      `);
      
      const remainingTables = remainingTablesResult.rows.map(row => row.tablename);
      
      if (remainingTables.length > 0) {
        console.log(`\n⚠️  Found ${remainingTables.length} additional tables not in our deletion list:`);
        for (const tableName of remainingTables) {
          console.log(`   Deleting additional table: ${tableName}`);
          await client.query(`DROP TABLE IF EXISTS ${tableName} CASCADE`);
          deletedCount++;
        }
      }
      
      // Commit the transaction
      await client.query('COMMIT');
      
      console.log(`\n✅ Successfully deleted ${deletedCount} tables`);
      console.log('🎉 Database cleanup completed!');
      
    } catch (error) {
      // Rollback on any error
      await client.query('ROLLBACK');
      throw error;
    }
    
  } catch (error) {
    console.error('\n❌ Error during table deletion:', error.message);
    console.error('   Full error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n⚠️  Process interrupted. Cleaning up...');
  process.exit(1);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  Process terminated. Cleaning up...');
  process.exit(1);
});

// Run the deletion if this file is executed directly
if (process.argv[1] === __filename) {
  deleteAllTables().catch(error => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
}

export default deleteAllTables;
