import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { storeDocumentWithLangChain } from '../utils/langchain_bridge.js';
import pdf from 'pdf-parse';

const router = express.Router();

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.txt', '.docx', '.pptx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type. Allowed: ${allowedTypes.join(', ')}`));
    }
  }
});

// Enhanced upload endpoint with LangChain
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.file;
    const uploadTime = new Date().toISOString();
    
    console.log(`📁 Processing file: ${file.originalname} (${file.size} bytes)`);
    
    // Create metadata
    const metadata = {
      filename: file.originalname,
      uploadTime,
      fileSize: file.size,
      mimeType: file.mimetype,
      processingMethod: 'langchain',
      originalExtension: path.extname(file.originalname).toLowerCase() // Preserve original extension
    };

    let success = false;
    let processingMethod = 'langchain';
    let chunksCreated = 0;
    let processingDetails = {};

    // Use LangChain for processing
    console.log('🔗 Using LangChain for document processing');
    
    try {
      const result = await storeDocumentWithLangChain(file.path, metadata);
      console.log('📊 LangChain result:', JSON.stringify(result, null, 2));
      
      if (typeof result === 'object' && result.success) {
        success = true;
        chunksCreated = result.chunks_created || 0;
        processingDetails = result;
        console.log(`✅ Document processed successfully with LangChain: ${chunksCreated} chunks created`);
      } else if (result === true) {
        // Backward compatibility
        success = true;
        console.log('✅ Document processed successfully with LangChain (legacy response)');
      } else {
        console.log('❌ LangChain processing returned false or invalid result:', result);
      }
    } catch (error) {
      console.error('❌ LangChain processing failed with error:');
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      // Try fallback processing
      try {
        console.log('🔄 Attempting fallback processing method...');
        const fallbackResult = await processWithFallbackMethod(file, metadata);
        if (fallbackResult) {
          success = true;
          processingMethod = 'langchain (fallback)';
          console.log('✅ Document processed with fallback method');
        } else {
          console.log('❌ Fallback processing also returned false');
        }
      } catch (fallbackError) {
        console.error('❌ Fallback processing also failed:', fallbackError.message);
      }
    }

    // Store metadata and get document count
    let documentCount = 0;
    if (success) {
      await storeFileMetadata(metadata);
      
      // Get updated document count from ChromaDB
      try {
        const { getLangChainDocumentCount } = await import('../utils/langchain_bridge.js');
        documentCount = await getLangChainDocumentCount();
      } catch (error) {
        console.warn('Could not get document count:', error.message);
      }
    }

    // Clean up uploaded file - ONLY if processing was successful
    let fileDeleted = false;
    if (success) {
      try {
        fs.unlinkSync(file.path);
        fileDeleted = true;
        console.log(`🗑️  Successfully deleted original file "${file.originalname}" (${file.size} bytes) to save storage space`);
        console.log(`📊 File chunks are now stored in ChromaDB vector database for efficient retrieval`);
      } catch (cleanupError) {
        console.warn('⚠️  Failed to clean up uploaded file:', cleanupError.message);
        console.warn('💾 Original file may still exist in uploads folder');
      }
    } else {
      console.log(`💾 Keeping original file "${file.originalname}" since processing failed`);
      console.log(`📁 File location: ${file.path}`);
    }

    if (success) {
      res.json({
        success: true,
        message: `✅ Document "${file.originalname}" processed and stored successfully!`,
        details: {
          message: 'File has been chunked and stored in ChromaDB vector database',
          chunksCreated: chunksCreated,
          originalFileDeleted: fileDeleted,
          documentChunksInDatabase: documentCount,
          processingMethod: processingMethod,
          storageStatus: 'Optimized - only vector embeddings retained',
          info: 'Original file deleted to save storage space. Document content is preserved as searchable chunks in the vector database.'
        },
        metadata: {
          ...metadata,
          processingMethod,
          fileDeleted,
          chunksCreated,
          totalDocumentsInDB: documentCount
        },
        processingDetails
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to process document',
        details: 'Document processing failed - the document could not be chunked and stored. Check server logs for more details.',
        originalFileDeleted: fileDeleted,
        troubleshooting: {
          fileKept: !fileDeleted,
          suggestions: [
            'Check if Ollama is running (ollama serve)',
            'Check if ChromaDB is accessible',
            'Verify file format is supported',
            'Check server logs for detailed error messages'
          ]
        }
      });
    }

  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up file if it exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.warn('Failed to clean up uploaded file:', cleanupError.message);
      }
    }
    
    res.status(500).json({
      error: 'Upload failed',
      details: error.message
    });
  }
});

// Process document with fallback method
async function processWithFallbackMethod(file, metadata) {
  try {
    console.log('📄 Using basic text extraction as fallback');
    let text = '';
    const ext = path.extname(file.originalname).toLowerCase();

    if (ext === '.pdf') {
      const buffer = fs.readFileSync(file.path);
      const pdfData = await pdf(buffer);
      text = pdfData.text;
    } else if (ext === '.txt') {
      text = fs.readFileSync(file.path, 'utf8');
    } else {
      // For other file types, try reading as text
      text = fs.readFileSync(file.path, 'utf8');
    }

    if (text.trim()) {
      // Instead of using the old storeText, we'll use LangChain with the extracted text
      // Create a temporary text file and process it with LangChain
      const tempTextFile = file.path + '.txt';
      fs.writeFileSync(tempTextFile, text);
      
      const result = await storeDocumentWithLangChain(tempTextFile, metadata);
      
      // Clean up temp file
      try {
        fs.unlinkSync(tempTextFile);
      } catch (cleanupError) {
        console.warn('Failed to clean up temp file:', cleanupError.message);
      }
      
      return result;
    }
    return false;
  } catch (error) {
    console.error('Fallback processing method failed:', error);
    return false;
  }
}

// Store file metadata
async function storeFileMetadata(metadata) {
  try {
    const metadataPath = './data/documents.json';
    let documents = [];
    
    if (fs.existsSync(metadataPath)) {
      const data = fs.readFileSync(metadataPath, 'utf8');
      documents = JSON.parse(data);
    }
    
    documents.push(metadata);
    
    // Ensure data directory exists
    if (!fs.existsSync('./data')) {
      fs.mkdirSync('./data', { recursive: true });
    }
    
    fs.writeFileSync(metadataPath, JSON.stringify(documents, null, 2));
  } catch (error) {
    console.error('Failed to store metadata:', error);
  }
}

// Get uploaded documents list
router.get('/documents', (req, res) => {
  try {
    const metadataPath = './data/documents.json';
    
    if (!fs.existsSync(metadataPath)) {
      return res.json({ documents: [] });
    }
    
    const data = fs.readFileSync(metadataPath, 'utf8');
    const documents = JSON.parse(data);
    
    // Group by processing method
    const summary = {
      total: documents.length,
      byMethod: documents.reduce((acc, doc) => {
        const method = doc.processingMethod || 'unknown';
        acc[method] = (acc[method] || 0) + 1;
        return acc;
      }, {}),
      recent: documents.slice(-5).reverse() // Last 5 documents
    };
    
    res.json({
      documents,
      summary
    });
  } catch (error) {
    console.error('Failed to get documents:', error);
    res.status(500).json({
      error: 'Failed to retrieve documents',
      details: error.message
    });
  }
});

// Health check for upload service
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    supportedFormats: ['.pdf', '.txt', '.docx', '.pptx'],
    maxFileSize: '10MB',
    processingMethod: 'langchain'
  });
});

export default router;
