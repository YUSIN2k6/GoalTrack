/**
 * @file JourneyDetailView.js
 * @description OOP Visual Roadmap Timeline View for a single Macro Goal Journey.
 * Features:
 * - Pin/Edit/Safe-Delete with confirmation modal
 * - Connected Milestone checkpoints (Completed, Active, Upcoming) + Summit banner
 * - Edit Milestone modal (title, dueDate, note) & note preview
 * - Inline Sub-Task checklist with scroll-position & rapid-entry focus preservation.
 */

class JourneyDetailView {
    /**
     * @param {AppController} app
     */
    constructor(app) {
        this.app = app;
        this.journeyId = null;
    }

    /**
     * Load and render the full visual roadmap for `this.journeyId`.
     * @param {HTMLElement} container
     * @param {string|null} [focusSubInputForId=null] - Optional milestoneId to re-focus sub-task input.
     */
    async render(container, focusSubInputForId = null) {
        if (!this.journeyId) {
            return this.app.navigate('overview');
        }

        const prevScrollTop = container.scrollTop;
        const data = await this.app.api.getJourneyDetail(this.journeyId);
        const { journey, milestones } = data;
        const activeId = journey.activeMilestone ? journey.activeMilestone.id : null;

        let countdownHtml = '';
        if (journey.targetDate) {
            const formattedTarget = this.app.formatDate(journey.targetDate);
            const label =
                journey.daysRemaining >= 0
                    ? `⏳ Đích đến: ${formattedTarget} (Còn ${journey.daysRemaining} ngày)`
                    : `📅 Hạn dự kiến: ${formattedTarget} (Quá hạn ${Math.abs(journey.daysRemaining)} ngày)`;
            countdownHtml = `<span class="badge ${journey.daysRemaining < 0 && !journey.isCompleted ? 'badge-amber' : 'badge-slate'}">${label}</span>`;
        }

        container.innerHTML = `
            <div style="max-width:920px;margin:0 auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                    <button class="btn btn-outline btn-sm" id="back-to-overview">← Quay lại bản đồ tổng</button>
                    <div style="display:flex;gap:8px;">
                        <button class="btn btn-outline btn-sm" id="pin-journey-btn">
                            ${journey.isPinned ? '📌 Bỏ ghim' : '📌 Ghim ưu tiên'}
                        </button>
                        <button class="btn btn-outline btn-sm" id="edit-journey-btn">✎ Sửa mục tiêu</button>
                        <button class="btn btn-danger-ghost btn-sm" id="delete-journey-btn">Xóa hành trình</button>
                    </div>
                </div>

                <!-- Macro Goal Hero Banner -->
                <div class="journey-hero-banner" style="border-top: 5px solid ${this.app.escapeHtml(journey.color)};">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:18px;flex-wrap:wrap;">
                        <div style="flex:1;">
                            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                                ${journey.isPinned ? '<span class="badge badge-amber">📌 Đã ghim</span>' : ''}
                                <span class="badge badge-indigo">${this.app.escapeHtml(journey.category)}</span>
                                ${countdownHtml}
                                ${journey.isCompleted ? '<span class="badge badge-emerald">🏆 ĐÃ CHINH PHỤC ĐÍCH ĐẾN</span>' : ''}
                            </div>
                            <h2 style="font-size:24px;">${this.app.escapeHtml(journey.title)}</h2>
                            ${
                                journey.motivation
                                    ? `<p style="font-size:13px;color:#475569;margin-top:6px;">🎯 <strong>Động lực:</strong> ${this.app.escapeHtml(journey.motivation)}</p>`
                                    : ''
                            }
                            ${
                                journey.reward
                                    ? `<p style="font-size:13px;color:#B45309;margin-top:4px;">🎁 <strong>Phần thưởng khi cán đích:</strong> ${this.app.escapeHtml(journey.reward)}</p>`
                                    : ''
                            }
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:28px;font-weight:bold;color:${journey.isCompleted ? '#059669' : this.app.escapeHtml(journey.color)};">
                                ${journey.progressPercent}%
                            </div>
                            <div style="font-size:12px;color:#64748B;">
                                ${journey.completedMilestones} / ${journey.totalMilestones} chặng hoàn thành
                            </div>
                        </div>
                    </div>

                    <div class="progress-bar-lg">
                        <div class="progress-bar-fill" style="width:${journey.progressPercent}%;background:${journey.isCompleted ? '#059669' : this.app.escapeHtml(journey.color)};"></div>
                    </div>
                </div>

                <!-- Connected Vertical Milestone Roadmap -->
                <div class="roadmap-timeline">
                    ${milestones
                        .map((m, idx) => this._renderMilestoneNode(m, idx, milestones.length, activeId))
                        .join('')}

                    <!-- Inline Add New Milestone Card -->
                    <div class="roadmap-node-wrap">
                        <div class="roadmap-node-marker" style="font-size:18px;">+</div>
                        <div class="milestone-card" style="background:#F8FAFC;border-style:dashed;">
                            <form id="add-milestone-form" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                                <input type="text" class="input-control" name="title" style="flex:2;min-width:220px;" placeholder="Thêm chặng mục tiêu nhỏ tiếp theo trên hành trình..." required />
                                <input type="date" class="input-control" name="dueDate" style="flex:1;max-width:165px;" title="Hạn dự kiến của chặng" />
                                <button type="submit" class="btn btn-indigo btn-sm">+ Thêm chặng</button>
                            </form>
                        </div>
                    </div>

                    <!-- Summit / Finish Line Node -->
                    <div class="roadmap-node-wrap ${journey.isCompleted ? 'completed' : ''}">
                        <div class="roadmap-node-marker">🏆</div>
                        <div class="summit-card">
                            <div>
                                <div style="font-size:11px;font-weight:bold;color:#B45309;text-transform:uppercase;">ĐÍCH ĐẾN CUỐI CÙNG (SUMMIT)</div>
                                <div style="font-size:16px;font-weight:bold;color:#78350F;margin-top:2px;">
                                    ${this.app.escapeHtml(journey.title)}
                                </div>
                                ${
                                    journey.reward
                                        ? `<div style="font-size:12px;color:#92400E;margin-top:3px;">🎁 Phần thưởng chờ bạn: <strong>${this.app.escapeHtml(journey.reward)}</strong></div>`
                                        : ''
                                }
                            </div>
                            <span class="badge ${journey.isCompleted ? 'badge-emerald' : 'badge-amber'}">
                                ${journey.isCompleted ? '✓ ĐÃ CHINH PHỤC!' : `Còn ${journey.totalMilestones - journey.completedMilestones} chặng nữa`}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Restore scroll position so ticking items deep down the roadmap never jumps to top
        container.scrollTop = prevScrollTop;

        if (focusSubInputForId) {
            const subForm = container.querySelector(`[data-add-sub-form="${focusSubInputForId}"] input[name="subText"]`);
            if (subForm) subForm.focus();
        }

        this._bindEvents(container, journey, milestones);
    }

    /** @private */
    _renderMilestoneNode(m, idx, total, activeId) {
        const isCurrent = !m.completed && m.id === activeId;
        const stateClass = m.completed ? 'completed' : isCurrent ? 'active-current' : '';
        const markerContent = m.completed ? '✓' : idx + 1;

        const subs = m.subTasks || [];
        const doneSubs = subs.filter((s) => s.done).length;

        const subTasksHtml = subs
            .map(
                (st) => `
                <div class="subtask-row">
                    <label class="subtask-label ${st.done ? 'done' : ''}">
                        <input type="checkbox" data-toggle-sub="${st.id}" data-sub-parent="${m.id}" ${st.done ? 'checked' : ''} />
                        <span>${this.app.escapeHtml(st.text)}</span>
                    </label>
                    <button class="icon-btn" data-del-sub="${st.id}" data-sub-parent="${m.id}" title="Xóa bước nhỏ" style="width:24px;height:24px;font-size:12px;">✕</button>
                </div>
            `
            )
            .join('');

        return `
            <div class="roadmap-node-wrap ${stateClass}">
                <div class="roadmap-node-marker">${markerContent}</div>
                <div class="milestone-card">
                    <div class="milestone-header">
                        <label class="milestone-title-row" style="cursor:pointer;">
                            <input type="checkbox" class="big-check" data-toggle-milestone="${m.id}" ${m.completed ? 'checked' : ''} />
                            <div>
                                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                                    <span style="font-size:11px;font-weight:bold;color:#64748B;text-transform:uppercase;">CHẶNG ${idx + 1}</span>
                                    ${isCurrent ? '<span class="badge badge-indigo">◉ ĐANG TẬP TRUNG</span>' : ''}
                                    ${m.completed ? '<span class="badge badge-emerald">✓ Đã đạt được</span>' : ''}
                                    ${m.dueDate ? `<span class="badge badge-slate">📅 ${this.app.formatDate(m.dueDate)}</span>` : ''}
                                    ${subs.length ? `<span class="badge badge-slate">${doneSubs}/${subs.length} việc nhỏ</span>` : ''}
                                </div>
                                <div class="milestone-title">${this.app.escapeHtml(m.title)}</div>
                            </div>
                        </label>

                        <div style="display:flex;gap:3px;align-items:center;">
                            <button class="icon-btn" data-edit-milestone="${m.id}" title="Sửa tên, hạn chót hoặc ghi chú chặng">✎</button>
                            <button class="icon-btn" data-move-milestone="${m.id}" data-dir="up" ${idx === 0 ? 'disabled' : ''} title="Đẩy lên trước">↑</button>
                            <button class="icon-btn" data-move-milestone="${m.id}" data-dir="down" ${idx === total - 1 ? 'disabled' : ''} title="Đẩy xuống sau">↓</button>
                            <button class="icon-btn" data-del-milestone="${m.id}" title="Xóa chặng này" style="color:#DC2626;">✕</button>
                        </div>
                    </div>

                    ${m.note ? `<div class="milestone-note-box">📝 ${this.app.escapeHtml(m.note)}</div>` : ''}

                    <!-- Bite-Sized Sub-Tasks Checklist inside each Milestone -->
                    <div class="subtask-section">
                        ${subs.length ? `<div class="subtask-list">${subTasksHtml}</div>` : ''}
                        <form class="subtask-add-row" data-add-sub-form="${m.id}">
                            <input type="text" class="input-control" name="subText" style="padding:7px 10px;font-size:12px;" placeholder="+ Chia thêm việc nhỏ cần làm cho chặng này (Enter để thêm)..." />
                            <button type="submit" class="btn btn-outline btn-sm">Thêm</button>
                        </form>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Open modal to edit a Milestone's title, dueDate, and note.
     * @private
     */
    _openEditMilestoneModal(container, milestone) {
        const html = `
            <form id="edit-milestone-form">
                <div class="form-group">
                    <label>Tên chặng mục tiêu nhỏ</label>
                    <input type="text" class="input-control" name="title" value="${this.app.escapeHtml(milestone.title)}" required />
                </div>
                <div class="form-group">
                    <label>Hạn hoàn thành dự kiến của chặng</label>
                    <input type="date" class="input-control" name="dueDate" value="${milestone.dueDate || ''}" />
                </div>
                <div class="form-group">
                    <label>Ghi chú / Tài liệu cần chuẩn bị cho chặng này</label>
                    <textarea class="textarea-control" name="note" rows="3" placeholder="Ghi chú cách thực hiện, nguồn tài liệu hoặc lưu ý quan trọng...">${this.app.escapeHtml(milestone.note || '')}</textarea>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="ms-edit-cancel">Hủy</button>
                    <button type="submit" class="btn btn-primary">Lưu chặng</button>
                </div>
            </form>
        `;
        this.app.openModal('Chỉnh sửa chặng mục tiêu', html);
        document.getElementById('ms-edit-cancel').addEventListener('click', () => this.app.closeModal());

        document.getElementById('edit-milestone-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try {
                await this.app.api.updateMilestone(milestone.id, {
                    title: fd.get('title'),
                    dueDate: fd.get('dueDate'),
                    note: fd.get('note')
                });
                this.app.closeModal();
                this.app.toast.show('Đã cập nhật thông tin chặng!', 'success');
                await this.render(container);
            } catch (err) {
                this.app.toast.show(err.message, 'error');
            }
        });
    }

    /**
     * Prompt confirmation before deleting an entire Goal Journey.
     * @private
     */
    _confirmDeleteJourney(journey) {
        const html = `
            <p style="font-size:14px;color:#334155;line-height:1.6;">
                Bạn có chắc chắn muốn xóa hành trình <strong>"${this.app.escapeHtml(journey.title)}"</strong> không?<br/>
                Toàn bộ các chặng mục tiêu nhỏ và nhật ký thuộc hành trình này cũng sẽ bị xóa vĩnh viễn.
            </p>
            <div class="modal-footer">
                <button type="button" class="btn btn-outline" id="del-j-cancel">Hủy</button>
                <button type="button" class="btn btn-primary" style="background:#dc2626;" id="del-j-confirm">Xác nhận xóa</button>
            </div>
        `;
        this.app.openModal('Xác nhận xóa hành trình', html);
        document.getElementById('del-j-cancel').addEventListener('click', () => this.app.closeModal());
        document.getElementById('del-j-confirm').addEventListener('click', async () => {
            try {
                await this.app.api.deleteJourney(journey.id);
                this.app.closeModal();
                this.app.toast.show('Đã xóa hành trình mục tiêu', 'success');
                await this.app.refreshSidebar();
                this.app.navigate('overview');
            } catch (err) {
                this.app.toast.show(err.message, 'error');
            }
        });
    }

    /** @private */
    _bindEvents(container, journey, milestones) {
        const refresh = async (focusSubId = null) => {
            await this.app.refreshSidebar();
            await this.render(container, focusSubId);
        };

        document.getElementById('back-to-overview').addEventListener('click', () => {
            this.app.navigate('overview');
        });

        document.getElementById('pin-journey-btn').addEventListener('click', async () => {
            try {
                await this.app.api.updateJourney(journey.id, { isPinned: !journey.isPinned });
                this.app.toast.show(
                    !journey.isPinned ? 'Đã ghim hành trình lên đầu!' : 'Đã bỏ ghim hành trình',
                    'success'
                );
                refresh();
            } catch (err) {
                this.app.toast.show(err.message, 'error');
            }
        });

        document.getElementById('edit-journey-btn').addEventListener('click', () => {
            this.app.journeyModal.open(journey);
        });

        document.getElementById('delete-journey-btn').addEventListener('click', () => {
            this._confirmDeleteJourney(journey);
        });

        // Add new Milestone checkpoint
        document.getElementById('add-milestone-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try {
                await this.app.api.createMilestone({
                    journeyId: journey.id,
                    title: fd.get('title'),
                    dueDate: fd.get('dueDate')
                });
                this.app.toast.show('Đã thêm chặng mục tiêu mới vào bản đồ!', 'success');
                refresh();
            } catch (err) {
                this.app.toast.show(err.message, 'error');
            }
        });

        // Edit Milestone
        container.querySelectorAll('[data-edit-milestone]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = milestones.find((m) => m.id === btn.dataset.editMilestone);
                if (target) this._openEditMilestoneModal(container, target);
            });
        });

        // Tick / Untick Milestone
        container.querySelectorAll('[data-toggle-milestone]').forEach((chk) => {
            chk.addEventListener('change', async () => {
                try {
                    const res = await this.app.api.toggleMilestone(chk.dataset.toggleMilestone);
                    if (res.milestone.completed) {
                        this.app.confetti.burst(85);
                        this.app.toast.show('Tuyệt vời! Bạn vừa chinh phục thêm 1 chặng mục tiêu!', 'success');
                    }
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        // Reorder Milestone
        container.querySelectorAll('[data-move-milestone]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await this.app.api.reorderMilestone(btn.dataset.moveMilestone, btn.dataset.dir);
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        // Delete Milestone
        container.querySelectorAll('[data-del-milestone]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await this.app.api.deleteMilestone(btn.dataset.delMilestone);
                    this.app.toast.show('Đã xóa chặng mục tiêu', 'info');
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        // Add Sub-Task (keeps input focused for rapid consecutive entry!)
        container.querySelectorAll('[data-add-sub-form]').forEach((form) => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = form.querySelector('input[name="subText"]');
                const text = input.value.trim();
                if (!text) return;
                const msId = form.dataset.addSubForm;
                try {
                    await this.app.api.addSubTask(msId, text);
                    refresh(msId);
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        // Tick / Untick Sub-Task
        container.querySelectorAll('[data-toggle-sub]').forEach((chk) => {
            chk.addEventListener('change', async () => {
                try {
                    const res = await this.app.api.toggleSubTask(
                        chk.dataset.subParent,
                        chk.dataset.toggleSub
                    );
                    if (res.milestone.completed) {
                        this.app.confetti.burst(85);
                        this.app.toast.show('Hoàn thành trọn vẹn tất cả việc nhỏ của chặng này!', 'success');
                    }
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });

        // Delete Sub-Task
        container.querySelectorAll('[data-del-sub]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await this.app.api.deleteSubTask(btn.dataset.subParent, btn.dataset.delSub);
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });
    }
}
