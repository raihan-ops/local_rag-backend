import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class LangChainBridge {
  constructor() {
    this.pythonPath = path.join(__dirname, '..', 'chromadb_env', 'bin', 'python');
    this.scriptPath = path.join(__dirname, 'langchain_storage.py');
  }

  async callPython(command, args = []) {
    return new Promise((resolve, reject) => {
      // Convert JavaScript booleans to Python booleans
      const convertedArgs = args.map(arg => {
        if (typeof arg === 'boolean') {
          return arg ? 'True' : 'False';
        }
        return arg;
      });

      const pythonScript = `
import sys
sys.path.append('${path.dirname(this.scriptPath)}')
from langchain_storage import ${command}
import json

try:
    # Parse arguments with proper boolean handling
    raw_args = ${JSON.stringify(convertedArgs)}
    processed_args = []
    
    for arg in raw_args:
        if isinstance(arg, dict):
            processed_args.append(arg)
        elif arg == 'True':
            processed_args.append(True)
        elif arg == 'False':
            processed_args.append(False)
        elif isinstance(arg, str):
            processed_args.append(arg)
        else:
            processed_args.append(arg)
    
    if len(processed_args) == 0:
        result = ${command}()
    elif len(processed_args) == 1:
        result = ${command}(processed_args[0])
    elif len(processed_args) == 2:
        result = ${command}(processed_args[0], processed_args[1])
    else:
        result = ${command}(*processed_args)
        
    print(json.dumps({"success": True, "data": result}))
except Exception as e:
    import traceback
    print(json.dumps({"success": False, "error": str(e), "traceback": traceback.format_exc()}))
`;

      const process = spawn(this.pythonPath, ['-c', pythonScript]);
      let output = '';
      let error = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        error += data.toString();
      });

      process.on('close', (code) => {
        console.log(`🐍 Python process completed with code: ${code}`);
        console.log(`📤 Python stdout:`, output);
        if (error) {
          console.log(`📤 Python stderr:`, error);
        }
        
        if (code !== 0) {
          reject(new Error(`Python process exited with code ${code}: ${error}`));
          return;
        }

        try {
          // Handle multiple lines - get the last line which should be our JSON
          const lines = output.trim().split('\n');
          const jsonLine = lines[lines.length - 1];
          console.log(`📋 Parsing JSON response:`, jsonLine);
          const result = JSON.parse(jsonLine);
          if (result.success) {
            resolve(result.data);
          } else {
            console.error(`❌ Python function failed:`, result.error);
            if (result.traceback) {
              console.error(`📋 Python traceback:`, result.traceback);
            }
            reject(new Error(result.error));
          }
        } catch (e) {
          console.error(`❌ Failed to parse Python output as JSON:`, e.message);
          console.error(`📋 Raw output:`, output);
          reject(new Error(`Failed to parse Python output: ${output}`));
        }
      });
    });
  }

  async storeDocument(filePath, metadata = {}) {
    try {
      const result = await this.callPython('store_document', [filePath, metadata]);
      return result;
    } catch (error) {
      console.error('Error storing document:', error);
      throw error;
    }
  }

  async queryDocuments(question, useConversation = true) {
    try {
      const result = await this.callPython('query_documents', [question, useConversation]);
      return result;
    } catch (error) {
      console.error('Error querying documents:', error);
      throw error;
    }
  }

  async resetConversation() {
    try {
      await this.callPython('reset_conversation');
      return true;
    } catch (error) {
      console.error('Error resetting conversation:', error);
      throw error;
    }
  }

  async getDocumentCount() {
    try {
      const result = await this.callPython('get_document_count');
      return result;
    } catch (error) {
      console.error('Error getting document count:', error);
      return 0;
    }
  }
}

// Singleton instance
let langchainBridge = null;

export function getLangChainBridge() {
  if (!langchainBridge) {
    langchainBridge = new LangChainBridge();
  }
  return langchainBridge;
}

// Export convenience functions
export async function storeDocumentWithLangChain(filePath, metadata = {}) {
  const bridge = getLangChainBridge();
  return await bridge.storeDocument(filePath, metadata);
}

export async function queryWithLangChain(question, useConversation = true) {
  const bridge = getLangChainBridge();
  return await bridge.queryDocuments(question, useConversation);
}

export async function resetLangChainConversation() {
  const bridge = getLangChainBridge();
  return await bridge.resetConversation();
}

export async function getLangChainDocumentCount() {
  const bridge = getLangChainBridge();
  return await bridge.getDocumentCount();
}
