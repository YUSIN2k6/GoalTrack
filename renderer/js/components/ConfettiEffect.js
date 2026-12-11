/**
 * @file ConfettiEffect.js
 * @description Lightweight OOP HTML5 Canvas confetti particle celebration
 * triggered whenever a user conquers a milestone or reaches 100% on a Goal Journey.
 */

class ConfettiEffect {
    constructor(canvasId = 'confetti-canvas') {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
        this.particles = [];
        this.animFrame = null;
    }

    /**
     * Launch a celebratory burst of colorful particles.
     * @param {number} [count=75]
     */
    burst(count = 75) {
        if (!this.canvas || !this.ctx) return;

        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        const colors = ['#4F46E5', '#059669', '#F59E0B', '#EC4899', '#0284C7', '#10B981'];
        const cx = this.canvas.width * 0.55;
        const cy = this.canvas.height * 0.28;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 3 + Math.random() * 9;
            this.particles.push({
                x: cx,
                y: cy,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 3,
                size: 5 + Math.random() * 6,
                color: colors[i % colors.length],
                rotation: Math.random() * 360,
                vRot: (Math.random() - 0.5) * 12,
                alpha: 1
            });
        }

        if (!this.animFrame) {
            this._loop();
        }
    }

    /** @private */
    _loop() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.particles = this.particles.filter((p) => p.alpha > 0.04);
        for (const p of this.particles) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.22; // gravity
            p.rotation += p.vRot;
            p.alpha -= 0.014;

            this.ctx.save();
            this.ctx.globalAlpha = Math.max(0, p.alpha);
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate((p.rotation * Math.PI) / 180);
            this.ctx.fillStyle = p.color;
            this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            this.ctx.restore();
        }

        if (this.particles.length > 0) {
            this.animFrame = requestAnimationFrame(() => this._loop());
        } else {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.animFrame = null;
        }
    }
}
