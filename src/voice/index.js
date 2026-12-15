// Main-process entry for voice input (push-to-talk). main.js requires this only
// when the user has turned voice input on, and the heavy parts (host, then the
// worker process) load only on first use. The engine never loads in this process.
const fs = require('fs');
const path = require('path');

function electronSpawn(packDir) {
  const { utilityProcess } = require('electron');
  const child = utilityProcess.fork(path.join(__dirname, 'worker.js'), [packDir], { stdio: 'ignore' });
  return { postMessage: (m) => child.postMessage(m), on: (evt, fn) => child.on(evt, fn), kill: () => child.kill() };
}

// True only when the speech library and the model files are both already on
// this PC. Checks only; loads nothing and never fetches anything.
function available(packDir, { resolve = require.resolve, exists = fs.existsSync } = {}) {
  try { resolve('@huggingface/transformers'); } catch { return false; }
  return exists(path.join(packDir, 'models'));
}

function createVoice({ packDir, spawn }) {
  let host = null;
  const getHost = () => host || (host = require('./host').createHost({ spawn: spawn ? () => spawn(packDir) : () => electronSpawn(packDir) }));
  return {
    getHost,
    shutdown: () => { if (host) { host.shutdown(); host = null; } },
  };
}

module.exports = { createVoice, available };
