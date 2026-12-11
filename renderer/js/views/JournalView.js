/**
 * @file JournalView.js
 * @description OOP View for logging reflections, study notes, and milestone wins along Goal Journeys.
 */

class JournalView {
    /**
     * @param {AppController} app
     */
    constructor(app) {
        this.app = app;
    }

    async render(container) {
        const [overview, journalRes] = await Promise.all([
            this.app.api.getOverview(),
            this.app.api.getJournals('all')
        ]);

        const journeys = overview.journeys || [];
        const entries = journalRes.entries || [];
        const journeyMap = Object.fromEntries(journeys.map((j) => [j.id, j.title]));

        container.innerHTML = `
            <div style="max-width:860px;margin:0 auto;">
                <div class="card">
                    <h3 style="font-size:16px;margin-bottom:12px;">✎ Ghi lại tiến bộ / bài học trên hành trình</h3>
                    <form id="journal-form">
                        <div class="form-row-2">
                            <div class="form-group">
                                <label>Thuộc hành trình mục tiêu</label>
                                <select class="select-control" name="journeyId">
                                    <option value="">— Ghi chú chung —</option>
                                    ${journeys
                                        .map(
                                            (j) =>
                                                `<option value="${j.id}">${this.app.escapeHtml(j.title)}</option>`
                                        )
                                        .join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Nhãn ghi chép</label>
                                <select class="select-control" name="tag">
                                    <option value="Tiến bộ">🌟 Tiến bộ đạt được</option>
                                    <option value="Tài liệu & Ghi chú">📚 Tài liệu &amp; Kiến thức</option>
                                    <option value="Kinh nghiệm">💡 Kinh nghiệm rút ra</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <textarea class="textarea-control" name="content" rows="3" placeholder="Ghi lại tiến độ đạt được, tài liệu quan trọng hoặc bài học rút ra hôm nay..." required></textarea>
                        </div>
                        <div style="display:flex;justify-content:flex-end;">
                            <button type="submit" class="btn btn-indigo btn-sm">+ Lưu nhật ký</button>
                        </div>
                    </form>
                </div>

                ${
                    entries.length
                        ? entries
                              .map(
                                  (e) => `
                            <div class="card" style="padding:16px 20px;">
                                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                                        <span class="badge badge-indigo">${this.app.escapeHtml(e.tag)}</span>
                                        ${
                                            journeyMap[e.journeyId]
                                                ? `<span class="badge badge-slate">${this.app.escapeHtml(journeyMap[e.journeyId])}</span>`
                                                : ''
                                        }
                                        <span style="font-size:12px;color:#94A3B8;">${e.createdAt.slice(0, 10)}</span>
                                    </div>
                                    <button class="icon-btn" data-del-journal="${e.id}" style="color:#DC2626;" title="Xóa">✕</button>
                                </div>
                                <p style="font-size:14px;color:#1E293B;white-space:pre-wrap;">${this.app.escapeHtml(e.content)}</p>
                            </div>
                        `
                              )
                              .join('')
                        : '<div class="card" style="text-align:center;color:#94A3B8;">Chưa có ghi chép nhật ký nào.</div>'
                }
            </div>
        `;

        document.getElementById('journal-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try {
                await this.app.api.createJournal({
                    journeyId: fd.get('journeyId'),
                    tag: fd.get('tag'),
                    content: fd.get('content')
                });
                this.app.toast.show('Đã lưu nhật ký hành trình!', 'success');
                this.render(container);
            } catch (err) {
                this.app.toast.show(err.message, 'error');
            }
        });

        container.querySelectorAll('[data-del-journal]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await this.app.api.deleteJournal(btn.dataset.delJournal);
                    this.render(container);
                } catch (err) {
                    this.app.toast.show(err.message, 'error');
                }
            });
        });
    }
}
