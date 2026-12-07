// The speech engine, loaded ONLY inside the voice utility process. Never
// required by the main process or any window.
// It is pluggable: the speech-to-text library and the model files are not
// shipped with the app yet, so until they are present this throws a plain
// error and voice input stays unavailable. It never downloads anything.
// Expected layout when present: <packDir>/models/Xenova/whisper-base.en/...
const path = require('path');

const WHISPER_ID = 'Xenova/whisper-base.en';

async function createEngine(packDir) {
  let lib;
  try { lib = await import('@huggingface/transformers'); } catch { throw new Error('voice engine not installed'); }
  const { env, pipeline } = lib;
  env.allowRemoteModels = false; // this process can never download anything
  env.allowLocalModels = true;
  env.localModelPath = path.join(packDir, 'models');
  let asr = null;

  return {
    async stt(samples) {
      if (!asr) asr = await pipeline('automatic-speech-recognition', WHISPER_ID, { device: 'cpu' });
      const out = await asr(samples);
      return String((out && out.text) || '').trim();
    },
  };
}

module.exports = { createEngine, WHISPER_ID };
