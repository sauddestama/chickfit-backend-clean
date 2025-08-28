require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306
};

async function generateTestData() {
    let connection;
    
    try {
        console.log('🎯 Generating Test Data for Postman Testing...\n');
        
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Database connected\n');
        
        // Create sample diagnoses for testing prescriptions
        console.log('📋 Creating sample diagnoses...');
        
        const diagnoses = [
            {
                user_id: 1, // Assuming farmer with ID 1 exists
                model_id: 1,
                image_id: 1,
                label: 'Coccidiosis',
                confidence: 0.85
            },
            {
                user_id: 1,
                model_id: 1, 
                image_id: 2,
                label: 'Newcastle Disease',
                confidence: 0.92
            },
            {
                user_id: 1,
                model_id: 1,
                image_id: 3,
                label: 'Healthy',
                confidence: 0.78
            }
        ];
        
        for (const diagnosis of diagnoses) {
            try {
                await connection.execute(`
                    INSERT IGNORE INTO diagnoses (user_id, model_id, image_id, label, confidence, created_at)
                    VALUES (?, ?, ?, ?, ?, NOW())
                `, [diagnosis.user_id, diagnosis.model_id, diagnosis.image_id, diagnosis.label, diagnosis.confidence]);
                
                console.log(`✅ Created diagnosis: ${diagnosis.label}`);
            } catch (error) {
                console.log(`ℹ️  Diagnosis ${diagnosis.label} may already exist`);
            }
        }
        
        // Create sample images for diagnoses
        console.log('\n🖼️  Creating sample images...');
        
        const images = [
            {
                user_id: 1,
                filename: 'chicken-sample-1.jpg',
                path: 'uploads/test/chicken-sample-1.jpg',
                source: 'upload'
            },
            {
                user_id: 1,
                filename: 'chicken-sample-2.jpg', 
                path: 'uploads/test/chicken-sample-2.jpg',
                source: 'upload'
            },
            {
                user_id: 1,
                filename: 'chicken-sample-3.jpg',
                path: 'uploads/test/chicken-sample-3.jpg',
                source: 'upload'
            }
        ];
        
        for (const image of images) {
            try {
                await connection.execute(`
                    INSERT IGNORE INTO images (user_id, filename, path, source, uploaded_at)
                    VALUES (?, ?, ?, ?, NOW())
                `, [image.user_id, image.filename, image.path, image.source]);
                
                console.log(`✅ Created image: ${image.filename}`);
            } catch (error) {
                console.log(`ℹ️  Image ${image.filename} may already exist`);
            }
        }
        
        // Create sample CNN model
        console.log('\n🤖 Creating sample CNN model...');
        
        try {
            await connection.execute(`
                INSERT IGNORE INTO cnn_models (name, version, accuracy, trained_by, source)
                VALUES ('ChickFit CNN v1.0', '1.0.0', 0.89, 1, 'manual')
            `);
            console.log('✅ Created CNN model');
        } catch (error) {
            console.log('ℹ️  CNN model may already exist');
        }
        
        // Create sample article
        console.log('\n📄 Creating sample article...');
        
        try {
            await connection.execute(`
                INSERT IGNORE INTO articles (admin_id, title, content, thumbnail_url, published)
                VALUES (?, ?, ?, ?, ?)
            `, [
                1, // Assuming admin with ID 1 exists
                'Common Poultry Diseases and Prevention',
                'This comprehensive guide covers the most common diseases affecting poultry and their prevention strategies. Coccidiosis is one of the most prevalent diseases in chickens, caused by parasites that affect the digestive system...',
                'https://example.com/poultry-diseases-thumbnail.jpg',
                true
            ]);
            console.log('✅ Created sample article');
        } catch (error) {
            console.log('ℹ️  Sample article may already exist');
        }
        
        // Verification
        console.log('\n📊 Test data verification:');
        
        const tables = [
            { name: 'diagnoses', query: 'SELECT COUNT(*) as count FROM diagnoses' },
            { name: 'images', query: 'SELECT COUNT(*) as count FROM images' },
            { name: 'cnn_models', query: 'SELECT COUNT(*) as count FROM cnn_models' },
            { name: 'articles', query: 'SELECT COUNT(*) as count FROM articles' }
        ];
        
        for (const table of tables) {
            const [count] = await connection.execute(table.query);
            console.log(`✅ ${table.name}: ${count[0].count} records`);
        }
        
        // Show sample IDs for Postman
        console.log('\n🔍 Sample IDs for Postman testing:');
        
        const [diagnosesIds] = await connection.execute('SELECT id, label FROM diagnoses LIMIT 3');
        diagnosesIds.forEach(d => {
            console.log(`📋 Diagnosis ID ${d.id}: ${d.label}`);
        });
        
        const [articlesIds] = await connection.execute('SELECT id, title FROM articles LIMIT 3');
        articlesIds.forEach(a => {
            console.log(`📄 Article ID ${a.id}: ${a.title}`);
        });
        
        console.log('\n🎉 Test data generation completed!');
        console.log('💡 Use these IDs in your Postman environment variables:');
        console.log('   - Set diagnosisId to one of the diagnosis IDs above');
        console.log('   - Set articleId to one of the article IDs above');
        console.log('   - Run Postman tests to verify API functionality');
        
    } catch (error) {
        console.error('❌ Test data generation failed:', error.message);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n🔌 Database connection closed');
        }
    }
}

generateTestData();