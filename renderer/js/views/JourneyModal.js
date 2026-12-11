/**
 * @file JourneyModal.js
 * @description OOP Modal for creating or editing a Macro Goal Journey
 * with clean, neutral placeholders and initial milestone breakdown.
 */

class JourneyModal {
    /**
     * @param {AppController} app
     */
    constructor(app) {
        this.app = app;
    }

    /**
     * Open modal to create a new Journey or edit an existing one.
     * @param {Object|null} [existing=null]
     */
    open(existing = null) {
        const isEdit = Boolean(existing && existing.id);
        const j = existing || {};
        const colors = ['#4F46E5', '#059669', '#D97706', '#E11D48', '#0284C7'];
        const selectedColor = j.color || colors[0];
        const categories = [
            'Học tập & Ngoại ngữ',
            'Sự nghiệp & Kỹ năng',
            'Tài chính cá nhân',
            'Sức khỏe & Thể chất',
            'Dự án cá nhân'
        ];

        const html = `
            <form id="journey-form">
                <div class="form-group">
                    <label>Tên mục tiêu lớn (Đích đến của hành trình)</label>
                    <input type="text" class="input-control" name="title" id="j-title" value="${this.app.escapeHtml(j.title || '')}" placeholder="Nhập mục tiêu lớn bạn muốn chinh phục..." required />
                </div>

                <div class="form-row-2">
                    <div class="form-group">
                        <label>Lĩnh vực</label>
                        <select class="select-control" name="category" id="j-category">
                            ${categories
                                .map(
                                    (c) =>
                                        `<option value="${this.app.escapeHtml(c)}" ${j.category === c ? 'selected' : ''}>${this.app.escapeHtml(c)}</option>`
                                )
                                .join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Ngày cán đích dự kiến</label>
                        <input type="date" class="input-control" name="targetDate" id="j-target-date" value="${j.targetDate || ''}" />
                    </div>
                </div>

                <div class="form-group">
                    <label>Động lực / Lý do quan trọng cần đạt được</label>
                    <input type="text" class="input-control" name="motivation" id="j-motivation" value="${this.app.escapeHtml(j.motivation || '')}" placeholder="Tại sao mục tiêu này có ý nghĩa với bạn?" />
                </div>

                <div class="form-row-2">
                    <div class="form-group">
                        <label>Phần thưởng tự thưởng khi hoàn thành</label>
                        <input type="text" class="input-control" name="reward" id="j-reward" value="${this.app.escapeHtml(j.reward || '')}" placeholder="Phần thưởng dành cho bản thân khi cán đích..." />
                    </div>
                    <div class="form-group">
                        <label>Màu sắc hành trình</label>
                        <input type="hidden" name="color" id="j-color" value="${selectedColor}" />
                        <div class="color-swatches" id="j-swatches">
                            ${colors
                                .map(
                                    (c) =>
                                        `<button type="button" class="color-swatch ${c === selectedColor ? 'selected' : ''}" data-color="${c}" style="background:${c};"></button>`
                                )
                                .join('')}
                        </div>
                    </div>
                </div>

                ${
                    !isEdit
                        ? `
                    <div class="form-group">
                        <label>Các chặng mục tiêu nhỏ ban đầu (Mỗi dòng là 1 chặng — có thể thêm/sửa thoải mái sau)</label>
                        <textarea class="textarea-control" name="milestonesText" id="j-milestones" rows="4" placeholder="Nhập từng chặng mục tiêu nhỏ (mỗi dòng 1 chặng)..."></textarea>
                    </div>
                `
                        : ''
                }

                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="j-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-primary">
                        ${isEdit ? 'Lưu thay đổi' : 'Khởi tạo hành trình →'}
                    </button>
                </div>
            </form>
        `;

        this.app.openModal(isEdit ? 'Chỉnh sửa mục tiêu' : 'Đặt mục tiêu & Lên lộ trình mới', html);

        document.getElementById('j-title').focus();

        // Color swatch picker
        document.getElementById('j-swatches').addEventListener('click', (e) => {
            const btn = e.target.closest('.color-swatch');
            if (!btn) return;
            document.querySelectorAll('.color-swatch').forEach((el) => el.classList.remove('selected'));
            btn.classList.add('selected');
            document.getElementById('j-color').value = btn.dataset.color;
        });

        document.getElementById('j-cancel-btn').addEventListener('click', () => this.app.closeModal());

        document.getElementById('journey-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const payload = {
                title: fd.get('title'),
                category: fd.get('category'),
                targetDate: fd.get('targetDate'),
                motivation: fd.get('motivation'),
                reward: fd.get('reward'),
                color: fd.get('color')
            };

            try {
                if (isEdit) {
                    await this.app.api.updateJourney(j.id, payload);
                    this.app.closeModal();
                    this.app.toast.show('Đã cập nhật hành trình mục tiêu!', 'success');
                    await this.app.refreshSidebar();
                    this.app.openJourney(j.id);
                } else {
                    const lines = String(fd.get('milestonesText') || '')
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean);
                    payload.initialMilestones = lines.map((title) => ({ title }));

                    const res = await this.app.api.createJourney(payload);
                    this.app.closeModal();
                    this.app.toast.show('Đã khởi tạo bản đồ hành trình mới!', 'success');
                    await this.app.refreshSidebar();
                    this.app.openJourney(res.journey.id);
                }
            } catch (err) {
                this.app.toast.show(err.message || 'Không thể lưu mục tiêu', 'error');
            }
        });
    }
}
