const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const fs = require('fs'), path = require('path'), os = require('os');
const cfgF = () => path.join(app.getPath('userData'), 'config.json');
const leer = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const carpeta = () => { const c = leer(cfgF(), {}); const f = c.folder || path.join(app.getPath('documents'), 'Presupuesto'); fs.mkdirSync(f, { recursive: true }); return f; };
const sub = n => { const d = path.join(carpeta(), n); fs.mkdirSync(d, { recursive: true }); return d; };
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
ipcMain.handle('extracto', (e, n, buf) => { fs.writeFileSync(path.join(sub('Extractos'), Date.now() + '_' + path.basename(n)), Buffer.from(buf)); return true; });
ipcMain.handle('pdf', async (e, n, html) => {
  const tmp = path.join(os.tmpdir(), 'presupuesto-' + Date.now() + '.html'); fs.writeFileSync(tmp, html);
  const w = new BrowserWindow({ show: false });
  try {
    await w.loadFile(tmp);
    const buf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true });
    const f = path.join(sub('PDF'), n); fs.writeFileSync(f, buf); shell.openPath(f); return f;
  } finally { w.destroy(); fs.unlink(tmp, () => {}); }
});
function crear() {
  const w = new BrowserWindow({ width: 1200, height: 820, minWidth: 900, minHeight: 600, backgroundColor: '#F8F9FA', title: 'Presupuesto',
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, 'preload.js') } });
  Menu.setApplicationMenu(null);
  w.loadFile('index.html');
}
app.whenReady().then(crear);
app.on('window-all-closed', () => app.quit());
