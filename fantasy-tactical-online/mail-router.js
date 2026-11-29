const express = require('express');
const router = express.Router();
const mails = require('./mail.json');

function config() {
  const base = String(process.env.SUPABASE_URL || 'https://lgeqwdiclodtmqjozire.supabase.co').replace(/\/$/, '');
  const key = String(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/^['"]|['"]$/g, '');
  return { base, key };
}
async function authenticate(req, res) {
  const { base, key } = config();
  if (!key) { res.status(503).json({ error: 'Máy chủ chưa cấu hình quyền xử lý thư.' }); return null; }
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) { res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' }); return null; }
  const response = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
  const user = await response.json().catch(() => ({}));
  if (!response.ok || !user.id) { res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' }); return null; }
  return { base, key, user };
}
async function accountFor(base, key, userId) {
  const url = base + '/rest/v1/game_accounts?select=username&user_id=eq.' + encodeURIComponent(userId) + '&limit=1';
  const response = await fetch(url, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  if (!response.ok) throw new Error('Không đọc được tài khoản game: ' + await response.text());
  const rows = await response.json();
  if (!rows.length) throw new Error('Không tìm thấy dữ liệu tài khoản game.');
  return rows[0];
}
router.get('/mail', async (req, res) => {
  try {
    const auth = await authenticate(req, res); if (!auth) return;
    const account = await accountFor(auth.base, auth.key, auth.user.id);
    const claimsUrl = auth.base + '/rest/v1/game_mail_claims?select=mail_id&user_id=eq.' + encodeURIComponent(auth.user.id);
    const claimsResponse = await fetch(claimsUrl, { headers: { apikey: auth.key, Authorization: 'Bearer ' + auth.key } });
    if (!claimsResponse.ok) throw new Error('Chưa cài đặt bảng thư. Hãy chạy file supabase-mailbox.sql trong Supabase SQL Editor.');
    const claims = await claimsResponse.json();
    const claimed = new Set(claims.map(x => x.mail_id));
    const username = String(account.username || '').toUpperCase();
    const visible = mails.filter(m => !m.recipient || String(m.recipient).toUpperCase() === username)
      .map(({ id, title, body, createdAt, attachments }) => ({ id, title, body, createdAt, attachments: attachments || {}, claimed: claimed.has(id) }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    res.json({ ok: true, mails: visible });
  } catch (error) {
    console.error('Mailbox list failed:', error);
    res.status(500).json({ error: error.message || 'Không tải được hộp thư.' });
  }
});
router.post('/mail/:id/claim', async (req, res) => {
  try {
    const auth = await authenticate(req, res); if (!auth) return;
    const mail = mails.find(m => m.id === req.params.id);
    if (!mail) return res.status(404).json({ error: 'Không tìm thấy thư.' });
    const account = await accountFor(auth.base, auth.key, auth.user.id);
    if (mail.recipient && String(mail.recipient).toUpperCase() !== String(account.username || '').toUpperCase())
      return res.status(403).json({ error: 'Thư này không gửi cho tài khoản của bạn.' });
    const reward = mail.attachments || {};
    const gold = Number(reward.gold || 0);
    const items = Array.isArray(reward.items) ? reward.items : [];
    if (!Number.isSafeInteger(gold) || gold < 0 || gold > 1000000000 || items.length > 20)
      return res.status(400).json({ error: 'Phần thưởng trong thư không hợp lệ.' });
    for (const item of items) {
      if (!item || !['helmet','armor','boots','weapon'].includes(item.type) || !['gray','blue','gold','red'].includes(item.tier) || !item.id || !item.name)
        return res.status(400).json({ error: 'Trang bị đính kèm không đúng định dạng game.' });
    }
    const rpc = await fetch(auth.base + '/rest/v1/rpc/claim_game_mail', {
      method: 'POST',
      headers: { apikey: auth.key, Authorization: 'Bearer ' + auth.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user_id: auth.user.id, p_mail_id: mail.id, p_reward: { gold, items } })
    });
    const result = await rpc.json().catch(() => ({}));
    if (!rpc.ok) {
      console.error('Mailbox claim RPC failed:', result);
      const detail = String(result.message || result.details || result.hint || '');
      if (/inventory full/i.test(detail)) return res.status(409).json({ error: 'Rương đồ đã đầy. Hãy trang bị hoặc bán bớt đồ rồi nhận thư lại.' });
      throw new Error('Không thể nhận thư. Hãy kiểm tra đã chạy SQL cài đặt hộp thư trên Supabase.');
    }
    if (result.claimed === false) return res.status(409).json({ error: 'Thư này đã được nhận trước đó.' });
    res.json({ ok: true, game_state: result.game_state || result });
  } catch (error) {
    console.error('Mailbox claim failed:', error);
    res.status(500).json({ error: error.message || 'Không thể nhận phần thưởng.' });
  }
});
module.exports = router;
