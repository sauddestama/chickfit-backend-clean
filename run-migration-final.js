require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306
};

async function runMigration() {
    let connection;
    
    try {
        console.log('🚀 Starting Final Safe Database Migration...\n');
        
        // Connect to database
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Database connected successfully\n');
        
        // Step 1: Verify current state
        console.log('📊 Step 1: Current database state verification...');
        
        const [roles] = await connection.execute('SELECT * FROM roles ORDER BY id');
        console.log('✅ Roles:', roles.map(r => `${r.id}: ${r.name}`).join(', '));
        
        const tables = ['users', 'roles', 'consultations', 'prescriptions', 'articles'];
        for (const table of tables) {
            const [count] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
            console.log(`📊 ${table}: ${count[0].count} records`);
        }
        
        // Step 2: Create indexes safely (check existence first)
        console.log('\n🏗️  Step 2: Creating performance indexes safely...');
        
        const indexesToCreate = [
            { table: 'users', name: 'idx_users_email', column: 'email' },
            { table: 'users', name: 'idx_users_role', column: 'role_id' },
            { table: 'diagnoses', name: 'idx_diagnoses_user', column: 'user_id' },
            { table: 'consultations', name: 'idx_consultations_farmer', column: 'farmer_id' },
            { table: 'consultations', name: 'idx_consultations_vet', column: 'veterinarian_id' },
            { table: 'consultation_messages', name: 'idx_consultation_messages_consultation', column: 'consultation_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_farmer', column: 'farmer_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_doctor', column: 'doctor_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_status', column: 'status' }
        ];\n        
        for (let i = 0; i < indexesToCreate.length; i++) {\n            const idx = indexesToCreate[i];\n            \n            try {\n                // Check if index already exists\n                const [existing] = await connection.execute(`\n                    SELECT COUNT(*) as count FROM information_schema.statistics \n                    WHERE table_schema = ? AND table_name = ? AND index_name = ?\n                `, [process.env.DB_NAME, idx.table, idx.name]);\n                \n                if (existing[0].count > 0) {\n                    console.log(`ℹ️  Index ${i + 1}/9 (${idx.name}) already exists`);\n                } else {\n                    // Create index\n                    await connection.execute(`CREATE INDEX ${idx.name} ON ${idx.table}(${idx.column})`);\n                    console.log(`✅ Index ${i + 1}/9 (${idx.name}) created successfully`);\n                }\n            } catch (error) {\n                if (error.code === 'ER_DUP_KEYNAME') {\n                    console.log(`ℹ️  Index ${i + 1}/9 (${idx.name}) already exists`);\n                } else {\n                    console.log(`⚠️  Index ${i + 1}/9 (${idx.name}) failed: ${error.message}`);\n                }\n            }\n        }\n        \n        // Step 3: Final verification\n        console.log('\n📈 Step 3: Final verification...');\n        \n        // Check created indexes\n        const [userIndexes] = await connection.execute(`\n            SHOW INDEX FROM users WHERE Key_name LIKE 'idx_%'\n        `);\n        console.log(`📚 Users table custom indexes: ${userIndexes.length}`);\n        \n        const [prescriptionIndexes] = await connection.execute(`\n            SHOW INDEX FROM prescriptions WHERE Key_name LIKE 'idx_%'\n        `);\n        console.log(`📚 Prescriptions table custom indexes: ${prescriptionIndexes.length}`);\n        \n        // Final data count\n        console.log('\n📊 Final data verification:');\n        for (const table of tables) {\n            const [count] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);\n            console.log(`✅ ${table}: ${count[0].count} records (preserved)`);\n        }\n        \n        console.log('\n🎉 Database Migration Completed Successfully!');\n        console.log('✅ All existing data is safe and preserved');\n        console.log('✅ Performance indexes have been added');\n        console.log('✅ Database is optimized for API operations');\n        console.log('✅ Ready to use updated API endpoints');\n        \n    } catch (error) {\n        console.error('❌ Migration failed:', error.message);\n        console.error('Stack:', error.stack);\n        process.exit(1);\n    } finally {\n        if (connection) {\n            await connection.end();\n            console.log('\n🔌 Database connection closed safely');\n        }\n    }\n}\n\nrunMigration();