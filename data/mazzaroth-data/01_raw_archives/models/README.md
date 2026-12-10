# models/ — Optional Model Placeholder

Intentionally empty. GGUF models are large and do not belong in this JSON data
tree. Keep them in a separate model directory or let Ollama/llama.cpp manage
them.

If you place one here, record name, quantization, source, license, and SHA-256
in `../../MANIFEST.csv`. Do not copy weights into SQLite or the vector store.
