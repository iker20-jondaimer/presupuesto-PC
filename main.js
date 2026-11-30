const { app, BrowserWindow, Menu } = require('electron');
function crear() {
  const w = new BrowserWindow({ width: 1200, height: 820, minWidth: 900, minHeight: 600,
    backgroundColor: '#F8F9FA', title: 'Presupuesto', webPreferences: { contextIsolation: true } });
  Menu.setApplicationMenu(null);
  w.loadFile('index.html');
}
app.whenReady().then(crear);
app.on('window-all-closed', () => app.quit());
