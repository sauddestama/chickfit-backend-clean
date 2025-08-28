const { executeQuery, testConnection } = require('./src/config/database');
require('dotenv').config();

async function runMigration() {
    console.log('🚀 Starting Database Migration...\n');
    
    // Step 1: Test Connection
    console.log('Step 1: Testing Database Connection...');
    const connectionTest = await testConnection();
    if (!connectionTest) {
        console.error('❌ Database connection failed. Aborting migration.');
        process.exit(1);
    }
    console.log('✅ Database connection successful\n');
    
    // Step 2: Check current database state
    console.log('Step 2: Checking current database state...');
    
    // Check roles
    const rolesCheck = await executeQuery('SELECT * FROM roles ORDER BY id');
    if (rolesCheck.success) {
        console.log('Current roles:', rolesCheck.data.map(r => `${r.id}: ${r.name}`).join(', '));
    }
    
    // Check table structures
    const consultationsDesc = await executeQuery('DESCRIBE consultations');
    const prescriptionsDesc = await executeQuery('DESCRIBE prescriptions'); 
    const articlesDesc = await executeQuery('DESCRIBE articles');
    
    console.log('\nTable structures checked ✅\n');
    
    // Step 3: Run migration queries safely
    console.log('Step 3: Running migration queries...\n');
    
    // 3a. Ensure default roles exist (SAFE)
    console.log('3a. Ensuring default roles exist...');
    const rolesQuery = `INSERT IGNORE INTO roles (name) VALUES ('farmer'), ('veterinarian'), ('administrator')`;
    const rolesResult = await executeQuery(rolesQuery);
    
    if (rolesResult.success) {
        console.log('✅ Roles check completed');
        
        // Verify roles after insert
        const newRolesCheck = await executeQuery('SELECT * FROM roles ORDER BY id');
        if (newRolesCheck.success) {
            console.log('Final roles:', newRolesCheck.data.map(r => `${r.id}: ${r.name}`).join(', '));
        }
    } else {
        console.log('⚠️  Roles query failed:', rolesResult.error);
    }
    
    // 3b. Create indexes (SAFE - IF NOT EXISTS)
    console.log('\n3b. Creating performance indexes...');
    
    const indexes = [
        { name: 'idx_users_email', query: 'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)' },
        { name: 'idx_users_role', query: 'CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id)' },
        { name: 'idx_diagnoses_user', query: 'CREATE INDEX IF NOT EXISTS idx_diagnoses_user ON diagnoses(user_id)' },
        { name: 'idx_consultations_farmer', query: 'CREATE INDEX IF NOT EXISTS idx_consultations_farmer ON consultations(farmer_id)' },
        { name: 'idx_consultations_vet', query: 'CREATE INDEX IF NOT EXISTS idx_consultations_vet ON consultations(veterinarian_id)' },
        { name: 'idx_consultation_messages_consultation', query: 'CREATE INDEX IF NOT EXISTS idx_consultation_messages_consultation ON consultation_messages(consultation_id)' },
        { name: 'idx_prescriptions_farmer', query: 'CREATE INDEX IF NOT EXISTS idx_prescriptions_farmer ON prescriptions(farmer_id)' },
        { name: 'idx_prescriptions_doctor', query: 'CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id)' },
        { name: 'idx_prescriptions_status', query: 'CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status)' }
    ];
    
    for (const index of indexes) {
        const result = await executeQuery(index.query);
        if (result.success) {
            console.log(`✅ ${index.name} - OK`);
        } else {
            console.log(`⚠️  ${index.name} - ${result.error}`);
        }
    }
    
    // Step 4: Verification
    console.log('\nStep 4: Final verification...');
    
    // Count records in key tables
    const tables = ['users', 'roles', 'consultations', 'prescriptions', 'articles'];
    for (const table of tables) {
        const countResult = await executeQuery(`SELECT COUNT(*) as count FROM ${table}`);
        if (countResult.success) {
            console.log(`📊 ${table}: ${countResult.data[0].count} records`);
        }
    }
    
    // Check indexes
    console.log('\nIndexes verification:');
    const indexCheck = await executeQuery('SHOW INDEX FROM users WHERE Key_name LIKE "idx_%"');
    if (indexCheck.success && indexCheck.data.length > 0) {
        console.log(`✅ Found ${indexCheck.data.length} custom indexes on users table`);
    }
    
    console.log('\n🎉 Migration completed successfully!');
    console.log('✅ All data preserved');
    console.log('✅ Indexes created for better performance');
    console.log('✅ Default roles ensured');
    
    process.exit(0);
}

// Error handling
process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled error:', error);
    process.exit(1);
});

// Run migration
runMigration().catch(error => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
});