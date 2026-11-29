(() => {
  const $ = id => document.getElementById(id);
  const button = $('accountOpenMailBtn');
  if (!button) return;
  let loading = false;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function request(path, options = {}) {
    const token = await window.FTCB_MAIL_ACCESS_TOKEN();
    const response = await fetch(path, { ...options, headers: { ...(options.headers || {}), Authorization: 'Bearer ' + token, ...(options.body ? { 'Content-Type': 'application/json' } : {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Yêu cầu không thành công.');
    return data;
  }
  function render(mails) {
    const root = $('mailboxList');
    if (!mails.length) { root.innerHTML = '<p class="muted">Hộp thư hiện chưa có thư mới.</p>'; return; }
    root.innerHTML = mails.map(mail => {
      const attachments = mail.attachments || {};
      const rewards = [];
      if (Number(attachments.gold) > 0) rewards.push(Number(attachments.gold).toLocaleString('vi-VN') + ' vàng');
      if (Array.isArray(attachments.items)) attachments.items.forEach(item => rewards.push(item.name || 'Trang bị'));
      const rewardHtml = rewards.length ? '<div class="mail-rewards">Đính kèm: ' + rewards.map(escapeHtml).join(' · ') + '</div>' : '<div class="mail-rewards">Thư thông báo</div>';
      return '<article class="mail-card' + (mail.claimed ? ' mail-claimed' : '') + '"><div class="mail-card-head"><strong>' + escapeHtml(mail.title) + '</strong><small>' + escapeHtml(mail.createdAt || '') + '</small></div><p>' + escapeHtml(mail.body).replace(/\n/g, '<br>') + '</p>' + rewardHtml + (mail.claimed ? '<span class="mail-status">Đã nhận</span>' : '<button class="primary wide mail-claim-btn" data-mail-id="' + escapeHtml(mail.id) + '" type="button">' + (rewards.length ? 'Nhận thư & phần thưởng' : 'Đánh dấu đã đọc') + '</button>') + '</article>';
    }).join('');
  }
  async function load() {
    if (loading) return;
    loading = true; $('mailboxStatus').textContent = 'Đang tải thư...'; $('mailboxRefreshBtn').disabled = true;
    try { const data = await request('/api/mail'); render(data.mails || []); $('mailboxStatus').textContent = ''; }
    catch (error) { $('mailboxStatus').textContent = error.message; }
    finally { loading = false; $('mailboxRefreshBtn').disabled = false; }
  }
  button.addEventListener('click', () => {
    const panel = $('mailboxPanel');
    const opening = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !opening);
    if (opening) load();
  });
  $('mailboxRefreshBtn').addEventListener('click', load);
  $('mailboxList').addEventListener('click', async event => {
    const btn = event.target.closest('[data-mail-id]');
    if (!btn || btn.disabled) return;
    btn.disabled = true; $('mailboxStatus').textContent = 'Đang nhận thư...';
    try {
      const data = await request('/api/mail/' + encodeURIComponent(btn.dataset.mailId) + '/claim', { method: 'POST' });
      if (data.game_state) window.FTCB_APPLY_MAIL_STATE(data.game_state);
      $('mailboxStatus').textContent = 'Đã nhận thư thành công.';
      await load();
    } catch (error) { $('mailboxStatus').textContent = error.message; btn.disabled = false; }
  });
})();
