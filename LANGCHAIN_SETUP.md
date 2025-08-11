# LangChain Integration Setup Guide

This guide will help you integrate LangChain into your existing RAG system for enhanced document processing and conversational AI capabilities.

## Quick Start

### 1. Install LangChain Dependencies
```bash
# Run the installation script
npm run install-langchain

# Or manually install:
source chromadb_env/bin/activate
pip install langchain langchain-community langchain-chroma langchain-ollama langchain-text-splitters langchainhub pypdf python-docx python-pptx beautifulsoup4 html2text
```

### 2. Start Enhanced Server
```bash
# Option 1: Use the enhanced server (recommended)
node server_enhanced.js

# Option 2: Keep using original server (limited LangChain features)
node server.js
```

### 3. Test LangChain Integration
```bash
npm run test-langchain
```

## API Comparison

### Original API (v1)
- **Upload**: `POST /api/upload`
- **Chat**: `POST /api/chat`
- **Features**: Basic chunking, simple retrieval

### Enhanced API (v2) with LangChain
- **Upload**: `POST /api/v2/upload`
- **Chat**: `POST /api/v2/chat`
- **Compare**: `POST /api/v2/chat/compare`
- **Status**: `GET /api/v2/chat/status`

## Usage Examples

### 1. Upload Document with LangChain
```bash
curl -X POST -F "file=@document.pdf" -F "useLangChain=true" \
  http://localhost:5000/api/v2/upload
```

### 2. Chat with LangChain Enhancement
```bash
curl -X POST http://localhost:5000/api/v2/chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What is this document about?",
    "useLangChain": true,
    "useConversation": true
  }'
```

### 3. Compare Both Implementations
```bash
curl -X POST http://localhost:5000/api/v2/chat/compare \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Summarize the main points"
  }'
```

## Key Benefits of LangChain Integration

### 1. Advanced Document Processing
- **Intelligent Chunking**: Respects sentence and paragraph boundaries
- **Multi-format Support**: PDF, DOCX, PPTX, HTML out of the box
- **Better Text Extraction**: Improved handling of complex documents

### 2. Enhanced Conversational AI
- **Memory Management**: Remembers conversation context
- **Better Prompting**: Template-based prompt engineering
- **Chain Management**: Sophisticated orchestration of AI workflows

### 3. Improved Retrieval
- **Semantic Search**: Better understanding of query intent
- **Context Awareness**: Maintains conversation state
- **Source Citations**: Better tracking of information sources

## Configuration Options

### Environment Variables
```bash
# LangChain specific settings
export LANGCHAIN_CHUNK_SIZE=800
export LANGCHAIN_CHUNK_OVERLAP=100
export LANGCHAIN_RETRIEVAL_K=3
export LANGCHAIN_MEMORY_TOKEN_LIMIT=1000
```

### Custom Model Configuration
Update `utils/langchain_storage.py`:
```python
# Use different models
embedding_model = "all-minilm"  # Smaller, faster
chat_model = "llama3:8b"       # Larger, more capable
```

## Troubleshooting

### Common Issues

1. **Python Module Not Found**
   ```bash
   # Ensure virtual environment is activated
   source chromadb_env/bin/activate
   pip install langchain langchain-community
   ```

2. **Model Loading Errors**
   ```bash
   # Check Ollama models
   ollama list
   ollama pull mistral:latest
   ollama pull nomic-embed-text
   ```

3. **ChromaDB Connection Issues**
   ```bash
   # Start ChromaDB server
   source chromadb_env/bin/activate
   chroma run --host localhost --port 8001
   ```

4. **Memory Issues with Large Documents**
   - Reduce chunk size in configuration
   - Use smaller embedding models
   - Process documents in batches

### Performance Optimization

1. **For Better Speed**:
   - Use smaller embedding models (`all-minilm`)
   - Reduce chunk overlap
   - Limit retrieval results

2. **For Better Quality**:
   - Use larger models (`mxbai-embed-large`)
   - Increase chunk overlap
   - Enable conversation memory

3. **For Better Memory Usage**:
   - Set memory token limits
   - Use conversation summary
   - Regular memory cleanup

## Migration from Original System

### Gradual Migration
1. **Phase 1**: Install LangChain, test with new endpoints
2. **Phase 2**: Migrate document uploads to LangChain
3. **Phase 3**: Switch primary chat interface to LangChain
4. **Phase 4**: Remove original implementation

### Data Migration
```bash
# Export existing ChromaDB data
# (Implementation depends on your current data structure)

# Import to LangChain ChromaDB
python migrate_data.py
```

## Advanced Features

### 1. Custom Document Loaders
Extend `langchain_storage.py` to support more formats:
```python
from langchain_community.document_loaders import UnstructuredHTMLLoader

# Add support for HTML files
if file_extension == '.html':
    loader = UnstructuredHTMLLoader(file_path)
```

### 2. Custom Retrievers
Implement specialized retrieval strategies:
```python
from langchain.retrievers import MultiQueryRetriever

retriever = MultiQueryRetriever.from_llm(
    retriever=vectorstore.as_retriever(),
    llm=llm
)
```

### 3. Chain Customization
Create domain-specific chains:
```python
from langchain.chains import StuffDocumentsChain

# Custom chain for technical documents
tech_chain = StuffDocumentsChain(
    llm_chain=llm_chain,
    document_variable_name="docs"
)
```

## Production Considerations

1. **Security**:
   - Add authentication to enhanced endpoints
   - Validate file uploads thoroughly
   - Implement rate limiting

2. **Scaling**:
   - Use Redis for session storage
   - Implement document processing queues
   - Monitor memory usage

3. **Monitoring**:
   - Add logging for LangChain operations
   - Track processing times
   - Monitor model performance

## Support

For issues specific to LangChain integration:
1. Check the test script output: `npm run test-langchain`
2. Review logs in the enhanced server
3. Compare behavior with original implementation using `/api/v2/chat/compare`

For general RAG system issues, refer to the main README.md troubleshooting section.
