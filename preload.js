/**
 * @file preload.js
 * @description Secure Electron preload script exposing Gateway URL and quitApp IPC.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopApi', {
    apiBaseUrl: 'http://127.0.0.1:4500/api',
    quitApp: () => ipcRenderer.invoke('quit-app')
});
