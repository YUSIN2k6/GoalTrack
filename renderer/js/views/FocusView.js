/**
 * @file FocusView.js
 * @description OOP Daily Focus Board automatically surfacing the Current Active Milestone
 * and pending bite-sized Sub-Tasks from every active Goal Journey.
 */

class FocusView {
    /**
     * @param {AppController} app
     */
    constructor(app) {
        this.app = app;
    }

    async render(container) {
        const data = await this.app.api.getOverview();
        const focusItems = data.focusItems || [];

        if (!focusItems.length) {
            container.innerHTML = `
                <div class="hero-empty">
                    <span class="badge badge-emerald" style="margin-bottom:12px;">✓ TẤT CẢ ĐỀU SẴN SÀNG</span>
                    <h2>Chưa có chặng nào đang chờ thực hiện</h2>
                    <p>Hãy đặt mục tiêu mới hoặc thêm các chặng nhỏ vào hành trình hiện có để tập trung chinh phục hôm nay.</p>
                    <button class="btn btn-indigo" id="focus-create-btn">+ Đặt mục tiêu mới</button>
                </div>
            `;
            document.getElementById('focus-create-btn').addEventListener('click', () => {
                this.app.journeyModal.open(null);
            });
            return;
        }

        container.innerHTML = `
            <div style="max-width:860px;margin:0 auto;">
                ${focusItems.map((item) => this._renderFocusCard(item)).join('')}
            </div>
        `;

        this._bindEvents(container);
    }

    /** @private */
    _renderFocusCard(item) {
        const m = item.milestone;
        const subs = m.subTasks || [];

        const subListHtml = subs.length
            ? `<div class="subtask-list" style="margin-top:12px;">
                ${subs
                    .map(
                        (st) => `
                    <div class="subtask-row">
                        <label class="subtask-label ${st.done ? 'done' : ''}">
                            <input type="checkbox" data-focus-sub="${st.id}" data-focus-parent="${m.id}" ${st.done ? 'checked' : ''} />
                            <span>${this.app.escapeHtml(st.text)}</span>
                        </label>
                    </div>
                `
                    )
                    .join('')}
               </div>`
            : `<p style="font-size:12px;color:#64748B;margin-top:10px;">Bạn có thể tick thẳng vào ô vuông bên trái khi đạt được chặng này, hoặc mở bản đồ để chia thêm việc nhỏ.</p>`;

        return `
            <div class="card" style="border-left: 5px solid ${this.app.escapeHtml(item.journeyColor)};">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span class="badge badge-indigo">${this.app.escapeHtml(item.journeyCategory)}</span>
                        <strong style="font-size:13px;color:#475569;">${this.app.escapeHtml(item.journeyTitle)} (${item.progressPercent}%)</strong>
                    </div>
                    <button class="btn btn-outline btn-sm" data-focus-open="${item.journeyId}">Xem bản đồ →</button>
                </div>

                <label style="display:flex;align-items:center;gap:12px;cursor:pointer;">
                    <input type="checkbox" class="big-check" data-focus-milestone="${m.id}" ${m.completed ? 'checked' : ''} />
                    <div style="font-size:17px;font-weight:bold;">
                        ◉ Chặng hiện tại: ${this.app.escapeHtml(m.title)}
                    </div>
                </label>

                ${subListHtml}
            </div>
        `;
    }

    /** @private */
    _bindEvents(container) {
        const refresh = async () => {
            await this.app.refreshSidebar();
            await this.render(container);
        };

        container.querySelectorAll('[data-focus-open]').forEach((btn) => {
            btn.addEventListener('click', () => this.app.openJourney(btn.dataset.focusOpen));
        });

        container.querySelectorAll('[data-focus-milestone]').forEach((chk) => {
            chk.addEventListener('change', async () => {
                try {
                    const res = await this.app.api.toggleMilestone(chk.dataset.focusMilestone);
                    if (res.milestone.completed) {
                        this.app.confetti.burst(80);
                        this.app.toast.show('Đã hoàn thành chặng! Tự động mở chặng tiếp theo.', 'success');
                    }
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        container.querySelectorAll('[data-focus-sub]').forEach((chk) => {
            chk.addEventListener('change', async () => {
                try {
                    const res = await this.app.api.toggleSubTask(
                        chk.dataset.focusParent,
                        chk.dataset.focusSub
                    );
                    if (res.milestone.completed) {
                        this.app.confetti.burst(80);
                        this.app.toast.show('Chặng mục tiêu đã hoàn tất!', 'success');
                    }
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });
    }
}
