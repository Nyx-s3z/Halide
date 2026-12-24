const { app, BrowserWindow } = require('electron');
const open = () => new BrowserWindow({ width: 1400, height: 900, autoHideMenuBar: true }).loadFile('app/index.html');
app.whenReady().then(() => {
  open();
  app.on('activate', () => BrowserWindow.getAllWindows().length || open());
});
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
