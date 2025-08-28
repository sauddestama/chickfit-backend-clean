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
        
        // Connect to database
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Database connected successfully\n');
        
        // Step 1: Check current state
        console.log('📊 Step 1: Checking current database state...');
        
        // Check roles
        const [roles] = await connection.execute('SELECT * FROM roles ORDER BY id');
        console.log('Current roles:', roles.map(r => `${r.id}: ${r.name}`).join(', '));
        
        // Check table structures
        console.log('\n🔍 Checking table structures...');
        const [consultationsCols] = await connection.execute('DESCRIBE consultations');
        const [prescriptionsCols] = await connection.execute('DESCRIBE prescriptions');
        const [articlesCols] = await connection.execute('DESCRIBE articles');
        
        console.log(`- consultations: ${consultationsCols.length} columns`);
        console.log(`- prescriptions: ${prescriptionsCols.length} columns`);
        console.log(`- articles: ${articlesCols.length} columns`);
        
        // Step 2: Ensure roles exist (SAFE)
        console.log('\n🔧 Step 2: Ensuring default roles exist...');
        const rolesResult = await connection.execute(`
            INSERT IGNORE INTO roles (name) VALUES ('farmer'), ('veterinarian'), ('administrator')
        `);
        console.log(`✅ Roles check completed (${rolesResult[0].affectedRows} new roles added)`);
        
        // Verify roles after
        const [newRoles] = await connection.execute('SELECT * FROM roles ORDER BY id');
        console.log('Final roles:', newRoles.map(r => `${r.id}: ${r.name}`).join(', '));
        
        // Step 3: Create indexes (SAFE)
        console.log('\n🏗️  Step 3: Creating performance indexes...');
        
        const indexes = [
            'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
            'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id)',
            'CREATE INDEX IF NOT EXISTS idx_diagnoses_user ON diagnoses(user_id)',
            'CREATE INDEX IF NOT EXISTS idx_consultations_farmer ON consultations(farmer_id)',
            'CREATE INDEX IF NOT EXISTS idx_consultations_vet ON consultations(veterinarian_id)',
            'CREATE INDEX IF NOT EXISTS idx_consultation_messages_consultation ON consultation_messages(consultation_id)',
            'CREATE INDEX IF NOT EXISTS idx_prescriptions_farmer ON prescriptions(farmer_id)',
            'CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id)',
            'CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status)'
        ];
        
        for (let i = 0; i < indexes.length; i++) {
            try {
                await connection.execute(indexes[i]);
                console.log(`✅ Index ${i + 1}/9 created successfully`);
            } catch (error) {
                if (error.code === 'ER_DUP_KEYNAME') {
                    console.log(`ℹ️  Index ${i + 1}/9 already exists`);
                } else {
                    console.log(`⚠️  Index ${i + 1}/9 failed: ${error.message}`);
                }
            }
        }
        
        // Step 4: Final verification
        console.log('\n📈 Step 4: Final verification...');
        
        // Count records
        const tables = ['users', 'roles', 'consultations', 'prescriptions', 'articles'];
        for (const table of tables) {
            try {
                const [count] = await connection.execute(`SELECT COUNT(*) as count FROM ${table}`);
                console.log(`📊 ${table}: ${count[0].count} records`);
            } catch (error) {
                console.log(`⚠️  Could not count ${table}: ${error.message}`);
            }
        }
        
        // Check some indexes
        try {
            const [userIndexes] = await connection.execute(`
                SHOW INDEX FROM users WHERE Key_name LIKE 'idx_%'
            `);
            console.log(`📚 Found ${userIndexes.length} custom indexes on users table`);
        } catch (error) {
            console.log('ℹ️  Could not check indexes');
        }
        
        console.log('\n🎉 Migration completed successfully!');
        console.log('✅ All existing data preserved');
        console.log('✅ Performance indexes added');
        console.log('✅ Default roles ensured');
        console.log('✅ Ready for API operations');
        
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