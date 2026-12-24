const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('halide', {
  request: (method, route, body) => ipcRenderer.invoke('halide:request', { method, route, body })
});
