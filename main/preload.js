const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('central', {
  call: (name, ...args) => ipcRenderer.invoke('call', name, ...args),
  on: (ch, fn) => { const h = (_e, ...a) => fn(...a); ipcRenderer.on(ch, h); return () => ipcRenderer.removeListener(ch, h); },
  pathFor: (file) => webUtils.getPathForFile(file),
});
