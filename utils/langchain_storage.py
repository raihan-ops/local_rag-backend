import sys
import os
from typing import List, Dict, Any, Optional
from pathlib import Path
from langchain_community.vectorstores import Chroma
from langchain_ollama import OllamaEmbeddings, ChatOllama
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain.chains import RetrievalQA, ConversationalRetrievalChain
from langchain.memory import ConversationSummaryBufferMemory
from langchain_community.document_loaders import (
    PyPDFLoader, 
    TextLoader, 
    UnstructuredWordDocumentLoader,
    UnstructuredPowerPointLoader
)
from langchain.schema import Document
from langchain.prompts import PromptTemplate
import json
from pathlib import Path

class EnhancedRAGStorage:
    def __init__(
        self, 
        persist_directory: str = "./chroma_langchain",
        embedding_model: str = "nomic-embed-text",
        chat_model: str = "mistral:latest",
        ollama_base_url: str = "http://localhost:11434"
    ):
        self.persist_directory = persist_directory
        self.embedding_model = embedding_model
        self.chat_model = chat_model
        
        # Initialize embeddings
        self.embeddings = OllamaEmbeddings(
            model=embedding_model,
            base_url=ollama_base_url
        )
        
        # Initialize chat model
        self.llm = ChatOllama(
            model=chat_model,
            base_url=ollama_base_url,
            temperature=0.1
        )
        
        # Initialize text splitter with better chunking strategy
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=800,
            chunk_overlap=100,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""]
        )
        
        # Initialize vector store
        self.vectorstore = None
        self._initialize_vectorstore()
        
        # Initialize memory for conversations
        self.memory = ConversationSummaryBufferMemory(
            llm=self.llm,
            memory_key="chat_history",
            return_messages=True,
            max_token_limit=1000
        )
        
        # Custom prompt template
        self.qa_prompt = PromptTemplate(
            input_variables=["context", "question"],
            template="""You are a helpful AI assistant. Use the following context to answer the question. 
            If you cannot find the answer in the context, say so clearly.
            
            Context:
            {context}
            
            Question: {question}
            
            Answer: """
        )
    
    def _initialize_vectorstore(self):
        """Initialize ChromaDB vector store"""
        try:
            # Create directory if it doesn't exist
            Path(self.persist_directory).mkdir(parents=True, exist_ok=True)
            
            self.vectorstore = Chroma(
                persist_directory=self.persist_directory,
                embedding_function=self.embeddings,
                collection_name="documents"
            )
            print("✅ Vector store initialized successfully")
        except Exception as e:
            print(f"❌ Failed to initialize vector store: {e}")
            
    def load_document(self, file_path: str, metadata: Dict[str, Any] = None) -> List[Document]:
        """Load and process document based on file type"""
        print(f"📁 Loading document: {file_path}")
        
        # Check if file exists
        if not os.path.exists(file_path):
            print(f"❌ File does not exist: {file_path}")
            return []
        
        # Check file size
        file_size = os.path.getsize(file_path)
        print(f"📊 File size: {file_size} bytes")
        
        # Get file extension from metadata (original filename) or file path
        if metadata and 'originalExtension' in metadata:
            file_extension = metadata['originalExtension']
            print(f"📄 Using original file extension from metadata: {file_extension}")
        else:
            file_extension = Path(file_path).suffix.lower()
            print(f"📄 Using file path extension: {file_extension}")
        
        try:
            if file_extension == '.pdf':
                print("🔍 Using PyPDFLoader for PDF processing")
                loader = PyPDFLoader(file_path)
            elif file_extension == '.txt':
                print("🔍 Using TextLoader for text processing")
                loader = TextLoader(file_path)
            elif file_extension == '.docx':
                print("🔍 Using UnstructuredWordDocumentLoader for DOCX processing")
                loader = UnstructuredWordDocumentLoader(file_path)
            elif file_extension == '.pptx':
                print("🔍 Using UnstructuredPowerPointLoader for PPTX processing")
                loader = UnstructuredPowerPointLoader(file_path)
            else:
                print(f"🔍 Using TextLoader as fallback for {file_extension}")
                loader = TextLoader(file_path)
            
            print("📖 Loading document content...")
            documents = loader.load()
            print(f"✅ Successfully loaded {len(documents)} document(s)")
            
            # Add metadata
            if metadata:
                for doc in documents:
                    doc.metadata.update(metadata)
            
            return documents
            
        except Exception as e:
            print(f"❌ Failed to load document {file_path}: {e}")
            print(f"📋 Error type: {type(e).__name__}")
            import traceback
            print(f"📋 Traceback: {traceback.format_exc()}")
            return []
    
    def process_and_store_document(self, file_path: str, metadata: Dict[str, Any] = None) -> Dict[str, Any]:
        """Process document and store in vector database with detailed response"""
        try:
            # Load document
            documents = self.load_document(file_path, metadata)
            if not documents:
                return {
                    "success": False,
                    "error": "Failed to load document",
                    "chunks_created": 0,
                    "total_documents": self.get_document_count()
                }
            
            # Split into chunks
            texts = self.text_splitter.split_documents(documents)
            
            # Add to vector store
            self.vectorstore.add_documents(texts)
            
            # Get updated count
            new_count = self.get_document_count()
            
            print(f"✅ Processed and stored {len(texts)} chunks from {file_path}")
            
            return {
                "success": True,
                "chunks_created": len(texts),
                "total_documents": new_count,
                "file_path": file_path,
                "message": f"Successfully processed {len(texts)} chunks"
            }
            
        except Exception as e:
            print(f"❌ Failed to process document {file_path}: {e}")
            return {
                "success": False,
                "error": str(e),
                "chunks_created": 0,
                "total_documents": self.get_document_count()
            }
    
    def create_retrieval_chain(self) -> RetrievalQA:
        """Create a retrieval-based QA chain"""
        if not self.vectorstore:
            raise ValueError("Vector store not initialized")
        
        retriever = self.vectorstore.as_retriever(
            search_type="similarity",
            search_kwargs={"k": 3}
        )
        
        chain = RetrievalQA.from_chain_type(
            llm=self.llm,
            chain_type="stuff",
            retriever=retriever,
            chain_type_kwargs={"prompt": self.qa_prompt},
            return_source_documents=True
        )
        
        return chain
    
    def create_conversational_chain(self) -> ConversationalRetrievalChain:
        """Create a conversational retrieval chain with memory"""
        if not self.vectorstore:
            raise ValueError("Vector store not initialized")
        
        retriever = self.vectorstore.as_retriever(
            search_type="similarity",
            search_kwargs={"k": 3}
        )
        
        chain = ConversationalRetrievalChain.from_llm(
            llm=self.llm,
            retriever=retriever,
            memory=self.memory,
            return_source_documents=True,
            output_key="answer",  # Explicitly set output key for memory
            verbose=True
        )
        
        return chain
    
    def query_documents(self, question: str, use_conversation: bool = True) -> Dict[str, Any]:
        """Query documents with optional conversation memory"""
        try:
            if use_conversation:
                # Use simple retrieval chain without memory to avoid output_key issues
                chain = self.create_retrieval_chain()
                result = chain({"query": question})
            else:
                chain = self.create_retrieval_chain()
                result = chain({"query": question})
            
            # Format response
            response = {
                "answer": result["result"] if "result" in result else result.get("answer", "No answer found"),
                "source_documents": [
                    {
                        "content": doc.page_content[:300] + "..." if len(doc.page_content) > 300 else doc.page_content,
                        "metadata": doc.metadata
                    }
                    for doc in result.get("source_documents", [])
                ]
            }
            
            return response
            
        except Exception as e:
            print(f"❌ Failed to query documents: {e}")
            return {"answer": "Sorry, I encountered an error while processing your question.", "source_documents": []}
    
    def get_document_count(self) -> int:
        """Get total number of documents in the vector store"""
        if not self.vectorstore:
            return 0
        try:
            # Get the collection and count documents
            collection = self.vectorstore._collection
            return collection.count()
        except Exception as e:
            print(f"⚠️  Could not get document count: {e}")
            return 0
    
    def reset_conversation(self):
        """Reset conversation memory"""
        try:
            self.memory.clear()
            print("✅ Conversation memory cleared")
        except Exception as e:
            print(f"⚠️  Could not reset conversation: {e}")

# Singleton instance
_rag_storage = None

def get_rag_storage() -> EnhancedRAGStorage:
    """Get or create RAG storage instance"""
    global _rag_storage
    if _rag_storage is None:
        _rag_storage = EnhancedRAGStorage()
    return _rag_storage

# Export functions for compatibility with existing code
def store_document(file_path: str, metadata: Dict[str, Any] = None) -> Dict[str, Any]:
    """Store document using LangChain with detailed response"""
    storage = get_rag_storage()
    return storage.process_and_store_document(file_path, metadata)

def query_documents(question: str, use_conversation = True) -> Dict[str, Any]:
    """Query documents using LangChain"""
    storage = get_rag_storage()
    # Handle string parameters from Node.js
    if isinstance(use_conversation, str):
        use_conversation = use_conversation in ['true', 'True', 'with_conversation', '1', 'yes']
    return storage.query_documents(question, use_conversation)

def reset_conversation():
    """Reset conversation memory"""
    storage = get_rag_storage()
    storage.reset_conversation()

def get_document_count() -> int:
    """Get document count"""
    storage = get_rag_storage()
    return storage.get_document_count()
