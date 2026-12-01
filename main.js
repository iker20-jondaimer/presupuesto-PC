const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os');
let sucio = false;
const cfgF = () => path.join(app.getPath('userData'), 'config.json');
const leer = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const carpeta = () => { const c = leer(cfgF(), {}); const f = c.folder || path.join(app.getPath('documents'), 'Presupuesto'); fs.mkdirSync(f, { recursive: true }); return f; };
const sub = n => { const d = path.join(carpeta(), n); fs.mkdirSync(d, { recursive: true }); return d; };
ipcMain.on('dirty', (e, f) => { sucio = !!f; });
ipcMain.handle('cfg', () => ({ folder: carpeta() }));
ipcMain.handle('load', () => leer(path.join(carpeta(), 'datos.json'), null));
ipcMain.handle('save', (e, d) => {
  const f = path.join(carpeta(), 'datos.json'), t = f + '.tmp';
  fs.writeFileSync(t, JSON.stringify(d, null, 1)); fs.renameSync(t, f);
  fs.copyFileSync(f, path.join(sub('Respaldos'), 'datos-' + new Date().toISOString().slice(0, 10) + '.json'));
  return true;
});
ipcMain.handle('elegir', async () => {
  const r = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled) return null;
  fs.writeFileSync(cfgF(), JSON.stringify({ folder: r.filePaths[0] }));
  return { folder: r.filePaths[0], data: leer(path.join(r.filePaths[0], 'datos.json'), null) };
});
ipcMain.handle('abrir', () => shell.openPath(carpeta()));
ipcMain.handle('exportar', (e, n, tipo, datos) => {
  const f = path.join(sub('Exportaciones'), path.basename(n));
  if (tipo === 'csv') fs.writeFileSync(f, datos, 'utf8');
  else {
    const X = require('xlsx'), wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet(datos);
    ws['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 20 }, { wch: 36 }, { wch: 14 }];
    X.utils.book_append_sheet(wb, ws, 'Movimientos'); X.writeFile(wb, f);
  }
  shell.openPath(f); return f;
});
ipcMain.handle('pdf', async (e, n, html) => {
  const tmp = path.join(os.tmpdir(), 'presupuesto-' + Date.now() + '.html'); fs.writeFileSync(tmp, html);
  const w = new BrowserWindow({ show: false });
  try {
    await w.loadFile(tmp);
    const buf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true });
    const f = path.join(sub('PDF'), path.basename(n)); fs.writeFileSync(f, buf); shell.openPath(f); return f;
  } finally { w.destroy(); fs.unlink(tmp, () => {}); }
});
ipcMain.handle('cerrar', e => { sucio = false; BrowserWindow.fromWebContents(e.sender).close(); });
function crear() {
  const w = new BrowserWindow({ width: 1200, height: 820, minWidth: 900, minHeight: 600, backgroundColor: '#F8F9FA', title: 'Presupuesto',
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js') } });
  Menu.setApplicationMenu(null);
  w.on('close', e => {
    if (!sucio) return;
    const r = dialog.showMessageBoxSync(w, { type: 'question', buttons: ['Guardar y salir', 'Salir sin guardar', 'Cancelar'], defaultId: 0, cancelId: 2,
      title: 'Presupuesto', message: 'Hay cambios sin guardar.', detail: '¿Desea guardarlos antes de salir?' });
    if (r === 2) e.preventDefault();
    else if (r === 0) { e.preventDefault(); w.webContents.send('pedir-guardar'); }
  });
  w.loadFile('index.html');
}
app.whenReady().then(crear);
app.on('window-all-closed', () => app.quit());
