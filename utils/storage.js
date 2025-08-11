import fetch from 'node-fetch';
import { ChromaClient } from 'chromadb';

// Configure ChromaDB client to connect to the server
const chroma = new ChromaClient({
  host: "localhost",
  port: 8001
});

let collection;
(async function init() {
  try {
    collection = await chroma.getOrCreateCollection({ 
      name: 'docs',
      embeddingFunction: null // We'll provide our own embeddings
    });
    console.log('ChromaDB collection initialized successfully');
  } catch (error) {
    console.error('Failed to initialize ChromaDB:', error.message);
  }
})();

export async function createEmbedding(text) {
  const res = await fetch('http://localhost:11434/api/embeddings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      model: 'nomic-embed-text', 
      prompt: text 
    })
  });
  const data = await res.json();
  return data.embedding;
}

export async function storeText(text, metadata = {}) {
  if (!text) return;
  if (!collection) {
    console.warn('ChromaDB collection not available, skipping text storage');
    return;
  }
  
  const max = 800;
  const paras = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const chunks = [];
  for (const p of paras) {
    if (p.length <= max) chunks.push(p);
    else for (let i = 0; i < p.length; i += max) chunks.push(p.slice(i, i + max));
  }

  for (const chunk of chunks) {
    try {
      const embedding = await createEmbedding(chunk);
      await collection.add({
        ids: [Date.now().toString() + '-' + Math.random().toString(36).slice(2,8)],
        documents: [chunk],
        metadatas: [metadata],
        embeddings: [embedding]
      });
    } catch (error) {
      console.error('Failed to process chunk:', error.message);
    }
  }
  console.log(`Stored ${chunks.length} text chunks in ChromaDB`);
}

export async function retrieve(query, topK = 3) {
  if (!collection) {
    console.warn('ChromaDB collection not available, returning empty results');
    return [];
  }
  
  try {
    const queryEmbedding = await createEmbedding(query);
    const results = await collection.query({ 
      queryEmbeddings: [queryEmbedding], 
      nResults: topK 
    });
    
    const docs = results.documents?.[0] || [];
    const metas = results.metadatas?.[0] || [];
    
    console.log(`Retrieved ${docs.length} documents for query: "${query}"`);
    return docs.map((d, i) => ({ text: d, metadata: metas[i] || {} }));
  } catch (error) {
    console.error('Failed to retrieve documents:', error.message);
    return [];
  }
}

export async function askOllama(chatHistory = [], retrievedDocs = [], userMessage) {
  const system = 'You are a helpful assistant. Use the supplied retrieved context to answer. Cite context when relevant.';
  const contextText = retrievedDocs.map((d, i) => `Context ${i+1}:\n${d.text}`).join('\n\n');

  const messages = [];
  messages.push({ role: 'system', content: system });
  for (const m of chatHistory) messages.push(m);
  if (contextText) messages.push({ role: 'user', content: `Retrieved context:\n${contextText}` });
  messages.push({ role: 'user', content: userMessage });

  const res = await fetch('http://localhost:8000/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'mistral:latest', messages, max_tokens: 800 })
  });
  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content ?? (data.output || JSON.stringify(data));
  return reply;
}
