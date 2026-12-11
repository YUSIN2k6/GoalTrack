/**
 * @file OverviewView.js
 * @description OOP View rendering the executive Goal Map Overview:
 * KPI metrics, status/keyword filter toolbar, and interactive Goal Journey cards.
 */

class OverviewView {
    /**
     * @param {AppController} app
     */
    constructor(app) {
        this.app = app;
        this.statusFilter = 'all'; // 'all' | 'active' | 'completed'
        this.searchQuery = '';
    }

    async render(container) {
        const data = await this.app.api.getOverview();
        const { kpis, journeys } = data;

        if (!journeys.length) {
            container.innerHTML = `
                <div class="hero-empty">
                    <span class="badge badge-indigo" style="margin-bottom:12px;">✦ BẮT ĐẦU HÀNH TRÌNH MỤC TIÊU</span>
                    <h2>Biến mục tiêu lớn thành lộ trình rõ ràng</h2>
                    <p>
                        Đặt mục tiêu lớn của bạn, chia nhỏ thành từng chặng cụ thể trên hành trình
                        và tick đánh dấu mỗi khi hoàn thành để tiến từng bước vững chắc tới đích đến.
                    </p>
                    <button class="btn btn-indigo" id="empty-create-btn">
                        + Đặt mục tiêu đầu tiên ngay
                    </button>
                </div>
            `;
            document.getElementById('empty-create-btn').addEventListener('click', () => {
                this.app.journeyModal.open(null);
            });
            return;
        }

        const filtered = journeys.filter((j) => {
            if (this.statusFilter === 'active' && j.isCompleted) return false;
            if (this.statusFilter === 'completed' && !j.isCompleted) return false;
            if (this.searchQuery) {
                const kw = this.searchQuery.toLowerCase();
                const matchTitle = j.title.toLowerCase().includes(kw);
                const matchCat = j.category.toLowerCase().includes(kw);
                if (!matchTitle && !matchCat) return false;
            }
            return true;
        });

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-label">Hành trình mục tiêu</div>
                    <div class="kpi-value">${kpis.totalJourneys}</div>
                    <div class="kpi-sub">Đã cán đích: <strong>${kpis.completedJourneys}</strong> hành trình</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Chặng nhỏ đã chinh phục</div>
                    <div class="kpi-value" style="color:#059669;">${kpis.completedMilestones} / ${kpis.totalMilestones}</div>
                    <div class="kpi-sub">Tổng các cột mốc trên bản đồ</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Tiến độ trung bình</div>
                    <div class="kpi-value" style="color:#4F46E5;">${kpis.avgProgress}%</div>
                    <div class="kpi-sub">Tính cả các bước nhỏ đã tick</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Nhật ký hành trình</div>
                    <div class="kpi-value">${kpis.journalCount}</div>
                    <div class="kpi-sub">Ghi chép bài học &amp; tiến bộ</div>
                </div>
            </div>

            <div class="filter-toolbar">
                <div class="filter-pills">
                    <button class="filter-pill ${this.statusFilter === 'all' ? 'active' : ''}" data-filter-status="all">
                        Tất cả (${journeys.length})
                    </button>
                    <button class="filter-pill ${this.statusFilter === 'active' ? 'active' : ''}" data-filter-status="active">
                        Đang thực hiện (${journeys.length - kpis.completedJourneys})
                    </button>
                    <button class="filter-pill ${this.statusFilter === 'completed' ? 'active' : ''}" data-filter-status="completed">
                        Đã cán đích (${kpis.completedJourneys})
                    </button>
                </div>
                <input type="text" id="overview-search" class="input-control" style="max-width:260px;" placeholder="Tìm kiếm mục tiêu..." value="${this.app.escapeHtml(this.searchQuery)}" />
            </div>

            ${
                filtered.length
                    ? `<div class="journey-grid">${filtered.map((j) => this._renderJourneyCard(j)).join('')}</div>`
                    : `<div class="card" style="text-align:center;color:#94A3B8;padding:36px;">Không tìm thấy hành trình nào phù hợp bộ lọc.</div>`
            }
        `;

        container.querySelectorAll('[data-filter-status]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.statusFilter = btn.dataset.filterStatus;
                this.render(container);
            });
        });

        const searchEl = document.getElementById('overview-search');
        searchEl.addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            const pos = e.target.selectionStart;
            this.render(container).then(() => {
                const nextInput = document.getElementById('overview-search');
                if (nextInput) {
                    nextInput.focus();
                    nextInput.setSelectionRange(pos, pos);
                }
            });
        });

        container.querySelectorAll('[data-open-journey]').forEach((card) => {
            card.addEventListener('click', () => {
                this.app.openJourney(card.dataset.openJourney);
            });
        });
    }

    /** @private */
    _renderJourneyCard(j) {
        let deadlineBadge = '';
        if (j.isCompleted) {
            deadlineBadge = '<span class="badge badge-emerald">🏆 Đã cán đích 100%</span>';
        } else if (j.daysRemaining !== null) {
            deadlineBadge =
                j.daysRemaining >= 0
                    ? `<span class="badge badge-slate">⏳ Còn ${j.daysRemaining} ngày</span>`
                    : `<span class="badge badge-amber">Quá hạn ${Math.abs(j.daysRemaining)} ngày</span>`;
        }

        const pinBadge = j.isPinned ? '<span class="badge badge-amber">📌 Đã ghim</span>' : '';

        const nextStepHtml = j.isCompleted
            ? `<div class="next-checkpoint-box" style="background:#ECFDF5;border-color:#A7F3D0;color:#065F46;">
                   <strong>🎉 Hoàn thành xuất sắc!</strong> ${j.reward ? 'Phần thưởng: ' + this.app.escapeHtml(j.reward) : ''}
               </div>`
            : j.activeMilestone
              ? `<div class="next-checkpoint-box">
                     <div style="font-size:11px;color:#64748B;font-weight:bold;text-transform:uppercase;">◉ Chặng đang chinh phục</div>
                     <div style="font-weight:bold;margin-top:3px;color:#0F172A;">${this.app.escapeHtml(j.activeMilestone.title)}</div>
                 </div>`
              : `<div class="next-checkpoint-box" style="color:#64748B;">Chưa có chặng nhỏ nào — bấm để thêm các chặng!</div>`;

        return `
            <div class="journey-card" data-open-journey="${j.id}" style="border-top: 4px solid ${this.app.escapeHtml(j.color)};">
                <div class="journey-card-top">
                    <div style="flex:1;">
                        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                            ${pinBadge}
                            <span class="badge badge-indigo">${this.app.escapeHtml(j.category)}</span>
                            ${deadlineBadge}
                        </div>
                        <h3 style="font-size:17px;line-height:1.35;">${this.app.escapeHtml(j.title)}</h3>
                    </div>
                    ${ProgressRing.render(j.progressPercent, j.color, 62)}
                </div>

                ${
                    j.motivation
                        ? `<p style="font-size:12px;color:#475569;font-style:italic;">"${this.app.escapeHtml(j.motivation)}"</p>`
                        : ''
                }

                ${nextStepHtml}

                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#64748B;margin-top:auto;padding-top:4px;">
                    <span>Đã đạt <strong>${j.completedMilestones}/${j.totalMilestones}</strong> chặng nhỏ</span>
                    <span style="color:#4F46E5;font-weight:bold;">Mở bản đồ hành trình →</span>
                </div>
            </div>
        `;
    }
}
