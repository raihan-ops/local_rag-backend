import { getLangChainBridge } from './utils/langchain_bridge.js';
import fs from 'fs';
import path from 'path';

async function testLangChainIntegration() {
  console.log('🧪 Testing LangChain Integration...\n');
  
  const bridge = getLangChainBridge();
  
  try {
    // Test 1: Check document count
    console.log('📊 Test 1: Getting document count...');
    const docCount = await bridge.getDocumentCount();
    console.log(`✅ Document count: ${docCount}\n`);
    
    // Test 2: Store a test document if sample exists
    const testDocPath = './sample-doc.md';
    if (fs.existsSync(testDocPath)) {
      console.log('📄 Test 2: Storing test document...');
      const metadata = {
        filename: 'sample-doc.md',
        uploadTime: new Date().toISOString(),
        testDocument: 'yes'
      };
      
      const storeResult = await bridge.storeDocument(testDocPath, metadata);
      console.log(`✅ Document stored: ${storeResult}\n`);
    } else {
      console.log('⚠️  Test 2: Skipped - sample-doc.md not found\n');
    }
    
    // Test 3: Query documents
    console.log('💬 Test 3: Querying documents...');
    const testQuestion = "What is this document about?";
    const queryResult = await bridge.queryDocuments(testQuestion, 'no_conversation');
    
    console.log(`Question: ${testQuestion}`);
    console.log(`Answer: ${queryResult.answer}`);
    console.log(`Retrieved ${queryResult.source_documents.length} source documents`);
    
    if (queryResult.source_documents.length > 0) {
      console.log('\nSource snippets:');
      queryResult.source_documents.forEach((doc, i) => {
        console.log(`${i + 1}. ${doc.content.slice(0, 100)}...`);
      });
    }
    console.log('');
    
    // Test 4: Test conversation memory
    console.log('🧠 Test 4: Testing conversation memory...');
    const followupQuestion = "Can you summarize the main points?";
    const conversationResult = await bridge.queryDocuments(followupQuestion, 'with_conversation');
    
    console.log(`Follow-up Question: ${followupQuestion}`);
    console.log(`Answer: ${conversationResult.answer}\n`);
    
    // Test 5: Reset conversation
    console.log('🔄 Test 5: Resetting conversation...');
    await bridge.resetConversation();
    console.log('✅ Conversation reset successfully\n');
    
    console.log('🎉 All tests completed successfully!');
    console.log('\nLangChain integration is working properly.');
    console.log('You can now use the enhanced API endpoints:');
    console.log('- POST /api/v2/upload (with useLangChain=true)');
    console.log('- POST /api/v2/chat (with useLangChain=true)');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\nTroubleshooting tips:');
    console.log('1. Make sure ChromaDB is running: chroma run --host localhost --port 8001');
    console.log('2. Make sure Ollama is running: ollama serve');
    console.log('3. Check if required models are installed: ollama list');
    console.log('4. Install LangChain dependencies: npm run install-langchain');
  }
}

// Run tests
testLangChainIntegration();
