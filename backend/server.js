// backend/server.js
require('dotenv').config();
const path = require('path');
const fastify = require('fastify')({ logger: true });
const mysql = require('mysql2/promise');

// Database connection
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'meowment4', // Sesuaikan dengan DB kamu
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
pool.getConnection()
  .then(connection => {
    console.log('✅ Connected to MySQL database');
    connection.release();
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
  });

// Make db available globally in fastify
fastify.decorate('db', pool);

// Register plugins
fastify.register(require('@fastify/cors'), {
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
});

fastify.register(require('@fastify/multipart'), { 
  attachFieldsToBody: true,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

fastify.register(require('@fastify/static'), {
  root: path.join(__dirname, 'uploads'),
  prefix: '/uploads/',
});

fastify.register(require('@fastify/jwt'), {
  secret: process.env.JWT_SECRET || 'rahasia_super_aman_meowment' 
});

// ✅ HEALTH CHECK 
fastify.get('/health', async (request, reply) => {
  return { status: 'OK', message: 'Server is running' };
});

// ✅ REGISTER ROUTES
fastify.register(require('./src/routes/kucingRoutes'), { prefix: '/api' });
fastify.register(require('./src/routes/wilayahRoutes'), { prefix: '/api' });
fastify.register(require('./src/routes/authRoutes'), { prefix: '/api/auth' });
fastify.register(require('./src/routes/donasiRoutes'), { prefix: '/api' });

// ✅ Error Handler
fastify.setErrorHandler((error, request, reply) => {
  request.log.error(error);
  
  if (error.validation) {
    return reply.status(400).send({ success: false, message: 'Validation error', errors: error.validation });
  }
  
  if (error.code?.startsWith('ER_')) {
    return reply.status(500).send({ success: false, message: 'Database error', error: error.message });
  }
  
  reply.status(error.statusCode || 500).send({ success: false, message: error.message || 'Internal server error' });
});

// ✅ JALANKAN SERVER
const start = async () => {
  try {
    const PORT = process.env.PORT || 3000;
    
    await fastify.listen({ 
      port: PORT,
      host: '0.0.0.0'
    });
    
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    
  } catch (err) {
    console.error('Error starting server:', err);
    process.exit(1);
  }
};

start();