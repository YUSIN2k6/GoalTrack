/**
 * @file AppController.js
 * @description Main OOP Frontend Controller for Goaltrack.
 * Coordinates view routing, quick-jump sidebar journeys, modals, confetti celebrations,
 * microservice health checks, and desktop quit IPC.
 */

class AppController {
    constructor() {
        this.api = new ApiClient();
        this.toast = new ToastManager();
        this.confetti = new ConfettiEffect();
        this.journeyModal = new JourneyModal(this);

        this.currentViewName = 'overview';
        this.activeJourneyId = null;

        this.viewContainer = document.getElementById('view-container');
        this.pageTitleEl = document.getElementById('page-title');
        this.pageSubtitleEl = document.getElementById('page-subtitle');
        this.sidebarJourneyList = document.getElementById('sidebar-journey-list');

        this.detailView = new JourneyDetailView(this);
        this.views = {
            overview: new OverviewView(this),
            focus: new FocusView(this),
            journal: new JournalView(this),
            detail: this.detailView
        };

        this.viewMeta = {
            overview: {
                title: 'Bản đồ hành trình mục tiêu',
                subtitle: 'Chia mục tiêu lớn thành các chặng nhỏ rõ ràng và tick chinh phục từng bước'
            },
            focus: {
                title: 'Tập trung hôm nay',
                subtitle: 'Danh sách các chặng hiện tại đang cần bạn hoàn thành tiếp theo'
            },
            journal: {
                title: 'Nhật ký hành trình',
                subtitle: 'Lưu lại ghi chú học tập, cột mốc đáng nhớ và kinh nghiệm trên đường tới đích'
            },
            detail: {
                title: 'Lộ trình chi tiết',
                subtitle: 'Tick vào từng bước nhỏ hoặc từng chặng khi bạn đạt được trên hành trình'
            }
        };
    }

    /** Escape HTML safely */
    escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /** Format YYYY-MM-DD into DD/MM/YYYY for Vietnamese readability */
    formatDate(iso) {
        if (!iso || !String(iso).includes('-')) return iso || '';
        const [y, m, d] = String(iso).slice(0, 10).split('-');
        return `${d}/${m}/${y}`;
    }

    async init() {
        this._bindGlobalEvents();
        await this._checkHealth();
        await this.refreshSidebar();
        await this.navigate('overview');
    }

    /** @private */
    _bindGlobalEvents() {
        document.getElementById('nav-menu').addEventListener('click', (e) => {
            const btn = e.target.closest('.nav-item');
            if (btn && btn.dataset.view) {
                this.activeJourneyId = null;
                this.navigate(btn.dataset.view);
            }
        });

        document.getElementById('create-journey-btn').addEventListener('click', () => {
            this.journeyModal.open(null);
        });

        document.getElementById('quit-app-btn').addEventListener('click', () => {
            if (window.desktopApi && window.desktopApi.quitApp) {
                window.desktopApi.quitApp();
            }
        });

        document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-backdrop').addEventListener('click', (e) => {
            if (e.target.id === 'modal-backdrop') this.closeModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    /** @private */
    async _checkHealth() {
        const el = document.getElementById('service-status');
        try {
            const res = await this.api.getHealth();
            const count = (res.services || []).length;
            el.innerHTML = `<span class="status-dot"></span><span>${count} Microservices Sẵn Sàng</span>`;
        } catch (_err) {
            el.innerHTML = `<span class="status-dot" style="background:#dc2626;"></span><span>Mất kết nối Gateway</span>`;
        }
    }

    /**
     * Populate the sidebar quick-jump list of Goal Journeys.
     */
    async refreshSidebar() {
        try {
            const data = await this.api.getOverview();
            const journeys = data.journeys || [];
            if (!journeys.length) {
                this.sidebarJourneyList.innerHTML =
                    '<div style="padding:6px 10px;font-size:12px;color:#94A3B8;">Chưa có hành trình nào</div>';
                return;
            }

            this.sidebarJourneyList.innerHTML = journeys
                .map(
                    (j) => `
                    <button class="sidebar-journey-btn ${this.activeJourneyId === j.id ? 'active' : ''}" data-side-journey="${j.id}">
                        <span style="display:flex;align-items:center;gap:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                            <span class="journey-dot" style="background:${this.escapeHtml(j.color)};"></span>
                            <span style="overflow:hidden;text-overflow:ellipsis;">${this.escapeHtml(j.title)}</span>
                        </span>
                        <span style="font-size:11px;color:#64748B;">${j.progressPercent}%</span>
                    </button>
                `
                )
                .join('');

            this.sidebarJourneyList.querySelectorAll('[data-side-journey]').forEach((btn) => {
                btn.addEventListener('click', () => this.openJourney(btn.dataset.sideJourney));
            });
        } catch (_e) {
            // Ignore transient refresh error
        }
    }

    /**
     * Open a specific Goal Journey's Visual Roadmap Timeline.
     * @param {string} journeyId
     */
    async openJourney(journeyId) {
        this.activeJourneyId = journeyId;
        this.detailView.journeyId = journeyId;
        await this.refreshSidebar();
        await this.navigate('detail');
    }

    async navigate(viewName) {
        if (!this.views[viewName]) return;
        this.currentViewName = viewName;

        document.querySelectorAll('.nav-item').forEach((el) => {
            el.classList.toggle('active', el.dataset.view === viewName);
        });
        if (viewName !== 'detail') {
            this.activeJourneyId = null;
            document.querySelectorAll('.sidebar-journey-btn').forEach((el) => el.classList.remove('active'));
        }

        const meta = this.viewMeta[viewName];
        this.pageTitleEl.textContent = meta.title;
        this.pageSubtitleEl.textContent = meta.subtitle;

        try {
            await this.views[viewName].render(this.viewContainer);
        } catch (err) {
            this.toast.show(err.message || 'Không thể tải dữ liệu', 'error');
        }
    }

    openModal(title, bodyHtml) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-backdrop').classList.remove('hidden');
    }

    closeModal() {
        document.getElementById('modal-backdrop').classList.add('hidden');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const app = new AppController();
    app.init();
});
