import express from 'express';
import { queryWithLangChain, resetLangChainConversation, getLangChainDocumentCount } from '../utils/langchain_bridge.js';

const router = express.Router();

// Enhanced chat endpoint with LangChain
router.post('/', async (req, res) => {
  try {
    const { message, useConversation = true } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'No message provided' });
    }

    // Use LangChain-enhanced RAG
    console.log('🔗 Using LangChain for query processing');
    const response = await queryWithLangChain(message, useConversation);
    
    // Format response
    const formattedResponse = {
      reply: response.answer,
      retrieved: response.source_documents.map(doc => ({
        snippet: doc.content,
        metadata: doc.metadata
      })),
      method: 'langchain'
    };

    res.json(formattedResponse);
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ 
      error: 'Chat error', 
      details: err.message 
    });
  }
});

// Reset conversation endpoint
router.post('/reset', async (req, res) => {
  try {
    await resetLangChainConversation();
    
    res.json({ 
      success: true, 
      method: 'langchain' 
    });
  } catch (err) {
    console.error('Reset error:', err);
    res.status(500).json({ 
      error: 'Reset error', 
      details: err.message 
    });
  }
});

// Get system status endpoint
router.get('/status', async (req, res) => {
  try {
    const langchainDocCount = await getLangChainDocumentCount();
    
    res.json({
      status: 'healthy',
      implementation: 'langchain',
      documentCount: langchainDocCount,
      features: [
        'Advanced document chunking',
        'Conversation memory',
        'Multiple file format support',
        'Enhanced retrieval chains'
      ]
    });
  } catch (err) {
    console.error('Status error:', err);
    res.status(500).json({ 
      error: 'Status check failed', 
      details: err.message 
    });
  }
});

export default router;
