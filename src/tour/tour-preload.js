const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tour', {
  steps: () => ipcRenderer.invoke('tour-steps'),
  done: () => ipcRenderer.send('tour-done'),
});
