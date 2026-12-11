/**
 * @file ProgressRing.js
 * @description OOP SVG circular progress ring renderer for Goal Journey cards.
 */

class ProgressRing {
    /**
     * Render a crisp circular SVG progress indicator.
     * @param {number} percent - 0 to 100.
     * @param {string} [color='#4F46E5'] - Stroke accent color.
     * @param {number} [size=60] - Width/height in px.
     * @returns {string} Inline SVG markup.
     */
    static render(percent = 0, color = '#4F46E5', size = 60) {
        const clamped = Math.min(100, Math.max(0, Math.round(percent)));
        const stroke = 5.5;
        const radius = (size - stroke) / 2;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (clamped / 100) * circumference;
        const activeColor = clamped >= 100 ? '#059669' : color;

        return `
            <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex-shrink:0;">
                <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="transparent" stroke="#E2E8F0" stroke-width="${stroke}" />
                <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="transparent" stroke="${activeColor}" stroke-width="${stroke}"
                        stroke-linecap="round"
                        stroke-dasharray="${circumference}"
                        stroke-dashoffset="${offset}"
                        transform="rotate(-90 ${size / 2} ${size / 2})" />
                <text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" font-size="12" font-weight="bold" fill="#0F172A">
                    ${clamped}%
                </text>
            </svg>
        `;
    }
}
