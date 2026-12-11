/**
 * @file main.js
 * @description Electron Main Process entry point for Goaltrack.
 * Boots the 4-microservice API Gateway and opens the Full-Screen Desktop UI.
 */

const path = require('path');
const { app, BrowserWindow, ipcMain } = require('electron');
const ApiGateway = require('./gateway/ApiGateway');

class GoaltrackApp {
    constructor() {
        this.mainWindow = null;
        this.gateway = new ApiGateway({
            gatewayPort: 4500,
            baseServicePort: 4501,
            dataDir: app.isPackaged
                ? path.join(app.getPath('userData'), 'data')
                : path.join(__dirname, 'data')
        });
    }

    /** Create Full-Screen BrowserWindow with F11 toggle */
    createWindow() {
        this.mainWindow = new BrowserWindow({
            width: 1380,
            height: 880,
            minWidth: 1080,
            minHeight: 700,
            fullscreen: true,
            backgroundColor: '#FFFFFF',
            icon: path.join(__dirname, 'renderer', 'assets', 'icon_Goaltrack.png'),
            title: 'Goaltrack — Bản Đồ Hành Trình Chinh Phục Mục Tiêu',
            webPreferences: {
                preload: path.join(__dirname, 'preload.js'),
                contextIsolation: true,
                nodeIntegration: false
            }
        });

        this.mainWindow.setMenuBarVisibility(false);

        this.mainWindow.webContents.on('before-input-event', (event, input) => {
            if (input.type === 'keyDown' && input.key === 'F11') {
                this.mainWindow.setFullScreen(!this.mainWindow.isFullScreen());
                event.preventDefault();
            }
        });

        this.mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    }

    /** @private */
    _registerIpcHandlers() {
        ipcMain.handle('quit-app', async () => {
            await this.gateway.stop();
            app.quit();
        });
    }

    /** Boot microservices and launch desktop window */
    async start() {
        await app.whenReady();
        await this.gateway.start();
        this._registerIpcHandlers();
        this.createWindow();

        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                this.createWindow();
            }
        });

        app.on('window-all-closed', async () => {
            await this.gateway.stop();
            if (process.platform !== 'darwin') {
                app.quit();
            }
        });
    }
}

const goaltrackApp = new GoaltrackApp();
goaltrackApp.start().catch((err) => {
    console.error('Failed to start Goaltrack:', err);
    app.quit();
});
