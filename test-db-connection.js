require('dotenv').config();
const mysql = require('mysql2/promise');

console.log('🔍 Testing Database Connection...');
console.log('Host:', process.env.DB_HOST);
console.log('User:', process.env.DB_USER);
console.log('Database:', process.env.DB_NAME);
console.log('Port:', process.env.DB_PORT);

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306
};

async function testDirectConnection() {
    try {
        console.log('\n📡 Attempting direct connection...');
        const connection = await mysql.createConnection(dbConfig);
        console.log('✅ Direct connection successful!');
        
        // Test simple query
        const [rows] = await connection.execute('SELECT * FROM roles');
        console.log('✅ Query test successful!');
        console.log('Current roles:', rows);
        
        await connection.end();
        return true;
    } catch (error) {
        console.error('❌ Connection error:', error.message);
        return false;
    }
}

testDirectConnection();