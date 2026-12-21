const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ledgerlyDesktop', {
  platform: process.platform,
  isElectron: true,
});
