#!/bin/bash

# Activate virtual environment
source chromadb_env/bin/activate

# Install LangChain and related packages
pip install langchain
pip install langchain-community
pip install langchain-chroma
pip install langchain-ollama
pip install langchain-text-splitters
pip install langchainhub

# Install additional document loaders
pip install pypdf
pip install python-docx
pip install python-pptx
pip install beautifulsoup4
pip install html2text

echo "LangChain installation completed!"
