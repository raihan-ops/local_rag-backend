import express from 'express';
import cors from 'cors';
import session from 'express-session';
import uploadRouter from './routes/upload.js';
import chatRouter from './routes/chat.js';

const app = express();

// CORS configuration - Allow all origins for public access
app.use(cors({ 
  origin: true, // Allow all origins
  credentials: true 
}));

app.use(express.json({ limit: '10mb' }));

// Session configuration
app.use(session({
  secret: 'replace-with-strong-secret-key-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: { 
    maxAge: 3600000, // 1 hour
    secure: false // Set to true in production with HTTPS
  }
}));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    implementation: 'langchain',
    features: {
      conversation_memory: true,
      multi_format_support: true,
      advanced_chunking: true
    }
  });
});

// API version information
app.get('/api/version', (req, res) => {
  res.json({
    version: '2.0.0',
    description: 'LangChain-enhanced RAG implementation',
    endpoints: ['/api/v2/upload', '/api/v2/chat', '/api/v2/chat/status'],
    langchain_features: [
      'Advanced document chunking',
      'Conversation memory',
      'Multiple file format support',
      'Improved retrieval chains',
      'Enhanced prompt templates'
    ]
  });
});

// LangChain-enhanced routes
app.use('/api/v2/upload', uploadRouter);
app.use('/api/v2/chat', chatRouter);

// Default route
app.get('/', (req, res) => {
  res.json({
    message: 'Local RAG Backend with LangChain Integration',
    version: '2.0.0',
    documentation: {
      health: 'GET /health',
      version: 'GET /api/version',
      api: {
        upload: 'POST /api/v2/upload',
        chat: 'POST /api/v2/chat',
        status: 'GET /api/v2/chat/status'
      }
    },
    getting_started: {
      setup: 'Run: npm run install-langchain',
      test: 'Run: npm run test-langchain',
      upload: 'POST /api/v2/upload with file in form-data',
      chat: 'POST /api/v2/chat with {"message": "your question"}'
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server Error:', error);
  
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'File too large',
      details: 'Maximum file size is 10MB'
    });
  }
  
  if (error.message.includes('Unsupported file type')) {
    return res.status(400).json({
      error: 'Unsupported file type',
      details: error.message
    });
  }
  
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// 404 handler - catch all unmatched routes
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
    method: req.method,
    available_endpoints: [
      'GET /',
      'GET /health',
      'GET /api/version',
      'POST /api/v2/upload',
      'POST /api/v2/chat',
      'GET /api/v2/chat/status'
    ]
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log('🚀 Local RAG Backend Server Started');
  console.log(`📍 Server running at: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`📚 API documentation: http://localhost:${PORT}/api/version`);
  console.log('');
  console.log('🔗 LangChain RAG API:');
  console.log(`   Upload: POST http://localhost:${PORT}/api/v2/upload`);
  console.log(`   Chat:   POST http://localhost:${PORT}/api/v2/chat`);
  console.log(`   Status: GET http://localhost:${PORT}/api/v2/chat/status`);
  console.log('');
  console.log('📖 Getting Started:');
  console.log('   1. Install LangChain: npm run install-langchain');
  console.log('   2. Test setup: npm run test-langchain');
  console.log('   3. Start ChromaDB: chroma run --host localhost --port 8001');
  console.log('   4. Start Ollama: ollama serve');
});
