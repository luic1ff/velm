// Bridge for Velm's own interface only. Web pages never get this file.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('velm', {
  send: (name, value) => ipcRenderer.send('velm', name, value),
  on: (name, run) => { ipcRenderer.on('velm:' + name, (event, value) => run(value)); }
});
