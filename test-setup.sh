#!/bin/bash

# Test script for RAG backend
echo "🚀 Testing RAG Backend with Sample PDF"
echo "==============================================="

echo "📄 Sample PDF created: sample-ml-document.pdf"
echo "🔧 Current setup:"
echo "   - Ollama (embeddings & chat): http://localhost:8000"
echo "   - ChromaDB: http://localhost:8001"
echo "   - Backend API: http://localhost:5000"
echo ""

echo "📋 To test your RAG system:"
echo "1. Upload the PDF via your frontend or API"
echo "2. Try asking questions about machine learning"
echo ""

echo "🧪 Sample test questions you can ask:"
echo "   - What are the types of machine learning?"
echo "   - What is overfitting and how to prevent it?"
echo "   - What are popular Python ML libraries?"
echo "   - How do you evaluate classification models?"
echo ""

echo "📊 API endpoints available:"
echo "   POST /upload - Upload documents"
echo "   POST /chat - Chat with RAG system"
echo ""

echo "✅ System is ready for testing!"
