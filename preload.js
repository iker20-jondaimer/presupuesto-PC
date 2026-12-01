const { contextBridge, ipcRenderer: i } = require('electron');
contextBridge.exposeInMainWorld('api', {
  cfg: () => i.invoke('cfg'), load: () => i.invoke('load'), save: d => i.invoke('save', d),
  elegir: () => i.invoke('elegir'), abrir: () => i.invoke('abrir'),
  pdf: (n, h) => i.invoke('pdf', n, h), exportar: (n, t, d) => i.invoke('exportar', n, t, d),
  dirty: f => i.send('dirty', f), alGuardar: cb => i.on('pedir-guardar', () => cb()), cerrar: () => i.invoke('cerrar')
});
