const { contextBridge, ipcRenderer: i } = require('electron');
contextBridge.exposeInMainWorld('api', {
  cfg: () => i.invoke('cfg'), load: () => i.invoke('load'), save: d => i.invoke('save', d),
  elegir: () => i.invoke('elegir'), abrir: () => i.invoke('abrir'),
  extracto: (n, b) => i.invoke('extracto', n, b), pdf: (n, h) => i.invoke('pdf', n, h)
});
