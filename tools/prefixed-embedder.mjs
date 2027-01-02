// Some embedding models (e5) expect a prefix such as "query: " on every text. Returns an embedder
// for worry-embed.js that adds it, or undefined when there is no prefix, so the app's own path is used.
// For comparing models (#131) only; loads the model the same way as worry-embed.js.
export async function prefixed(modelPath, prefix) {
  if (!prefix) return undefined;
  const { getLlama } = await import('node-llama-cpp');
  const llama = await getLlama({ gpu: false, logLevel: 'error' });
  const model = await llama.loadModel({ modelPath });
  const ctx = await model.createEmbeddingContext({ contextSize: 256 });
  return { getEmbeddingFor: (text) => ctx.getEmbeddingFor(prefix + text) };
}
