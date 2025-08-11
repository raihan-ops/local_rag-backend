# Local RAG Backend

A local Retrieval-Augmented Generation (RAG) system backend that allows you to upload documents, store them in a vector database, and query them using natural language with AI assistance.

## What This Project Does

This is a **local RAG (Retrieval-Augmented Generation) system** that:

1. **Document Processing**: Upload PDF, text, and other documents
2. **Vector Storage**: Converts documents into embeddings and stores them in ChromaDB
3. **Intelligent Search**: Retrieves relevant document chunks based on your queries
4. **AI-Powered Responses**: Uses Ollama to generate contextual answers using retrieved documents

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Documents     │───▶│   Text Chunks    │───▶│   Embeddings    │
│   (PDF, TXT)    │    │   (800 chars)    │    │   (Vectors)     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User Query    │───▶│   Vector Search  │◄───│   ChromaDB      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐    ┌──────────────────┐
│   Ollama LLM    │◄───│ Retrieved Context│
│   (mistral)     │    │   (Top 3 docs)   │
└─────────────────┘    └──────────────────┘
```

## Features

- 📄 **Document Upload**: Support for PDF and text files
- 🔍 **Semantic Search**: Vector-based similarity search using embeddings
- 🤖 **AI Chat**: Chat with your documents using Ollama
- 🗄️ **Local Storage**: Everything runs locally - no cloud dependencies
- ⚡ **Fast Retrieval**: ChromaDB for efficient vector storage and retrieval
- 🌐 **REST API**: Clean HTTP endpoints for integration

## Prerequisites

Before setting up this project, you need to install:

### 1. Node.js and npm
```bash
# Check if installed
node --version
npm --version

# If not installed, download from https://nodejs.org/
```

### 2. Python 3.8+
```bash
# Check if installed
python3 --version

# If not installed, download from https://python.org/
```

### 3. Ollama
```bash
# Install Ollama from https://ollama.ai/
# After installation, pull required models:
ollama pull mistral:latest
ollama pull nomic-embed-text
```

### 4. Required Ollama Models

This project requires specific AI models to function properly:

#### Embedding Model: `nomic-embed-text`
- **Purpose**: Converts text into vector embeddings for similarity search
- **Size**: ~274MB
- **Provider**: Nomic AI
- **Install**: `ollama pull nomic-embed-text`

#### Chat Model: `mistral:latest`
- **Purpose**: Generates AI responses based on retrieved document context
- **Size**: ~4.1GB
- **Provider**: Mistral AI
- **Install**: `ollama pull mistral:latest`

```bash
# Pull both required models
ollama pull nomic-embed-text
ollama pull mistral:latest

# Verify models are installed
ollama list

# Expected output should include:
# nomic-embed-text:latest
# mistral:latest
```

**Alternative Models** (Optional):
- **Embedding**: `all-minilm` (smaller, 23MB) or `mxbai-embed-large` (larger, better quality)
- **Chat**: `llama3:8b` (8GB), `codellama:7b` (3.8GB), or `phi3:mini` (2.3GB)

To use alternative models, update the model names in `utils/storage.js`.

## Installation & Setup

### Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone <your-repo-url>
cd local-rag-backend

# Install Node.js dependencies
npm install

# Create Python virtual environment
python3 -m venv chromadb_env

# Activate virtual environment
# On Linux/Mac:
source chromadb_env/bin/activate
# On Windows:
# chromadb_env\Scripts\activate

# Install Python dependencies
pip install chromadb
```

### Step 2: Start Required Services

```bash
# Terminal 1: Start ChromaDB server
source chromadb_env/bin/activate
chroma run --host localhost --port 8001

# Terminal 2: Start Ollama (if not running as service)
ollama serve

# Terminal 3: Start the Node.js server
npm start
```

### Step 3: Verify Setup

```bash
# Check if services are running:
curl http://localhost:3000/health          # Node.js server
curl http://localhost:8001/api/v1/version  # ChromaDB
curl http://localhost:11434/api/tags       # Ollama

# Verify required models are installed:
ollama list | grep "nomic-embed-text"
ollama list | grep "mistral"

# Test model functionality:
ollama run nomic-embed-text "test embedding"
ollama run mistral "Hello, how are you?"
```

## Project Structure

```
local-rag-backend/
├── server.js                 # Main Express server
├── package.json              # Node.js dependencies
├── .gitignore                # Git ignore rules
├── utils/
│   └── storage.js            # ChromaDB and Ollama integration
├── routes/
│   ├── upload.js             # File upload endpoints
│   └── chat.js               # Chat/query endpoints
├── uploads/                  # Temporary file storage
├── data/
│   └── documents.json        # Document metadata
├── test/
│   └── data/                 # Test files
├── chroma/                   # ChromaDB data (auto-generated)
└── chromadb_env/             # Python virtual environment
```

## API Endpoints

### Upload Document
```bash
POST /upload
Content-Type: multipart/form-data

curl -X POST -F "file=@document.pdf" http://localhost:3000/upload
```

### Chat with Documents
```bash
POST /chat
Content-Type: application/json

curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is this document about?"}'
```

### Health Check
```bash
GET /health

curl http://localhost:3000/health
```

## How It Works

### 1. Document Processing
- Upload documents via `/upload` endpoint
- Text is extracted from PDFs using `pdf-parse`
- Content is split into 800-character chunks
- Each chunk gets metadata (filename, upload date, etc.)

### 2. Embedding Generation
- Each text chunk is sent to Ollama's `nomic-embed-text` model
- Creates high-dimensional vector representations
- Vectors are stored in ChromaDB with associated text and metadata

### 3. Query Processing
- User query is converted to embedding using the same model
- ChromaDB performs similarity search to find relevant chunks
- Top 3 most similar chunks are retrieved

### 4. Response Generation
- Retrieved chunks are provided as context to Ollama's `mistral` model
- LLM generates response based on the context and user query
- Response includes citations to source documents

## Configuration

### Environment Variables (Optional)
Create a `.env` file for custom configuration:

```env
PORT=3000
CHROMA_HOST=localhost
CHROMA_PORT=8001
OLLAMA_HOST=localhost
OLLAMA_PORT=11434
EMBEDDING_MODEL=nomic-embed-text
CHAT_MODEL=mistral:latest
MAX_CHUNK_SIZE=800
RETRIEVAL_COUNT=3
```

### Model Configuration
- **Embedding Model**: `nomic-embed-text` (fast, good quality)
- **Chat Model**: `mistral:latest` (balanced performance)
- **Chunk Size**: 800 characters (optimal for context)
- **Retrieval**: Top 3 chunks per query

## Troubleshooting

### Common Issues

1. **ChromaDB Connection Failed**
   ```bash
   # Check if ChromaDB is running
   curl http://localhost:8001/api/v1/version
   
   # Restart ChromaDB
   source chromadb_env/bin/activate
   chroma run --host localhost --port 8001
   ```

2. **Ollama Models Not Found**
   ```bash
   # Check available models
   ollama list
   
   # Pull required models if missing
   ollama pull mistral:latest
   ollama pull nomic-embed-text
   
   # If models fail to download, check:
   # - Internet connection
   # - Disk space (mistral requires ~4GB)
   # - Ollama service is running: ollama serve
   ```

3. **Model Loading Errors**
   ```bash
   # Test models individually
   ollama run mistral "test"
   ollama run nomic-embed-text "test"
   
   # Check Ollama logs for errors
   ollama logs
   
   # Restart Ollama service if needed
   ollama serve
   ```

4. **Upload Fails**
   - Check if `uploads/` directory exists
   - Verify file size limits (default: 10MB)
   - Check file permissions

4. **Empty Query Results**
   - Ensure documents are uploaded and processed
   - Check ChromaDB collection: should contain embedded documents
   - Try simpler queries first

### Logs and Debugging

```bash
# Check server logs
npm start

# Check ChromaDB logs
chroma run --host localhost --port 8001 --log-level DEBUG

# Check Ollama logs
ollama logs
```

## Performance Tips

1. **For Better Search**:
   - Use specific, descriptive queries
   - Include key terms from your documents
   - Ask direct questions rather than broad topics

2. **For Faster Processing**:
   - Keep document sizes reasonable (<10MB)
   - Use text files when possible (faster than PDF parsing)
   - Consider splitting very large documents

3. **Resource Usage**:
   - Ollama models use GPU if available
   - ChromaDB uses disk storage (persistent)
   - Monitor RAM usage with large document collections

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

**Note**: If you encounter GitHub's file size limit errors when pushing, ensure you haven't accidentally committed `node_modules/`, `chroma/`, or other large files. The `.gitignore` file should prevent this, but if it happens:

```bash
# Remove large files from git history
git filter-branch --tree-filter 'rm -rf node_modules chroma' --prune-empty HEAD
git for-each-ref --format='delete %(refname)' refs/original | git update-ref --stdin
git reflog expire --expire=now --all
git gc --prune=now --aggressive
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Search existing GitHub issues
3. Create a new issue with detailed description and logs

---

**Note**: This is a local development setup. For production deployment, consider adding authentication, rate limiting, and additional security measures.
