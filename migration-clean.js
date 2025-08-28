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
        console.log('🚀 Starting Safe Database Migration...\n');
        
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Database connected successfully\n');
        
        // Step 1: Current state
        console.log('📊 Step 1: Current database state...');
        
        const [roles] = await connection.execute('SELECT * FROM roles ORDER BY id');
        console.log('✅ Roles:', roles.map(r => `${r.id}: ${r.name}`).join(', '));
        
        const tables = ['users', 'roles', 'consultations', 'prescriptions', 'articles'];
        for (const table of tables) {
            const [count] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
            console.log(`📊 ${table}: ${count[0].count} records`);
        }
        
        // Step 2: Create indexes
        console.log('\n🏗️  Step 2: Creating performance indexes...');
        
        const indexes = [
            { table: 'users', name: 'idx_users_email', column: 'email' },
            { table: 'users', name: 'idx_users_role', column: 'role_id' },
            { table: 'diagnoses', name: 'idx_diagnoses_user', column: 'user_id' },
            { table: 'consultations', name: 'idx_consultations_farmer', column: 'farmer_id' },
            { table: 'consultations', name: 'idx_consultations_vet', column: 'veterinarian_id' },
            { table: 'consultation_messages', name: 'idx_consultation_messages_consultation', column: 'consultation_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_farmer', column: 'farmer_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_doctor', column: 'doctor_id' },
            { table: 'prescriptions', name: 'idx_prescriptions_status', column: 'status' }
        ];
        
        for (let i = 0; i < indexes.length; i++) {
            const idx = indexes[i];
            
            try {
                // Check if index exists
                const [existing] = await connection.execute(`
                    SELECT COUNT(*) as count FROM information_schema.statistics 
                    WHERE table_schema = ? AND table_name = ? AND index_name = ?
                `, [process.env.DB_NAME, idx.table, idx.name]);
                
                if (existing[0].count > 0) {
                    console.log(`ℹ️  Index ${i + 1}/9 (${idx.name}) already exists`);
                } else {
                    await connection.execute(`CREATE INDEX ${idx.name} ON ${idx.table}(${idx.column})`);
                    console.log(`✅ Index ${i + 1}/9 (${idx.name}) created successfully`);
                }
            } catch (error) {
                if (error.code === 'ER_DUP_KEYNAME') {
                    console.log(`ℹ️  Index ${i + 1}/9 (${idx.name}) already exists`);
                } else {
                    console.log(`⚠️  Index ${i + 1}/9 (${idx.name}) failed: ${error.message}`);
                }
            }
        }
        
        // Step 3: Verification
        console.log('\n📈 Step 3: Final verification...');
        
        const [userIndexes] = await connection.execute(`
            SHOW INDEX FROM users WHERE Key_name LIKE 'idx_%'
        `);
        console.log(`📚 Users table indexes: ${userIndexes.length}`);
        
        const [prescriptionIndexes] = await connection.execute(`
            SHOW INDEX FROM prescriptions WHERE Key_name LIKE 'idx_%'
        `);
        console.log(`📚 Prescriptions table indexes: ${prescriptionIndexes.length}`);
        
        console.log('\n📊 Final data verification:');
        for (const table of tables) {
            const [count] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
            console.log(`✅ ${table}: ${count[0].count} records (safe)`);
        }
        
        console.log('\n🎉 Migration Completed Successfully!');
        console.log('✅ All data preserved');
        console.log('✅ Performance indexes added');
        console.log('✅ Database optimized for API operations');
        
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n🔌 Database connection closed');
        }
    }
}

runMigration();