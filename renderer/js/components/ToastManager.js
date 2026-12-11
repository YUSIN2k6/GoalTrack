/**
 * @file ToastManager.js
 * @description OOP toast notification manager for instant visual feedback.
 */

class ToastManager {
    constructor(containerId = 'toast-container') {
        this.container = document.getElementById(containerId);
    }

    show(message, type = 'info', duration = 3000) {
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.textContent = message;
        this.container.appendChild(el);
        setTimeout(() => el.remove(), duration);
    }
}
