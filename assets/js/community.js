/* 留言板前端（免注册版）：昵称 + 内容直接提交，数据存 Cloudflare D1。
 * 昵称记在 localStorage，下次自动填好。 */
(function () {
  'use strict';

  var NICK_KEY = 'gp-nick';
  var VID_KEY = 'gp-vid';

  function $(id) { return document.getElementById(id); }

  function vid() {
    var v = '';
    try { v = localStorage.getItem(VID_KEY) || ''; } catch (e) { v = ''; }
    if (!/^[A-Za-z0-9_-]{6,48}$/.test(v)) {
      v = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem(VID_KEY, v); } catch (e) { /* 隐私模式忽略 */ }
    }
    return v;
  }

  function api(path, body) {
    var opt = { headers: { 'Content-Type': 'application/json' } };
    if (body) { opt.method = 'POST'; opt.body = JSON.stringify(body); }
    return fetch('/api' + path, opt).then(function (r) {
      return r.json().catch(function () {
        return { ok: false, error: '服务返回异常（' + r.status + '）' };
      });
    }).catch(function () {
      return { ok: false, error: '网络不通，请检查连接后重试' };
    });
  }

  function tip(el, text, kind) {
    el.textContent = text || '';
    el.className = 'cm-msg' + (text ? ' is-show' : '') + (kind === 'err' ? ' is-err' : '');
  }

  function fmtTime(s) {
    if (!s) return '';
    return String(s).replace('T', ' ').slice(0, 16);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function renderList(items) {
    var box = $('msgList');
    box.innerHTML = '';
    if (!items.length) {
      box.appendChild(el('p', 'cm-empty', '还没有留言，来做第一个吧。'));
      return;
    }
    items.forEach(function (m) {
      var card = el('article', 'cm-item');

      var head = el('div', 'cm-item-head');
      head.appendChild(el('span', 'cm-ava', (m.name || '?').slice(0, 1)));
      var meta = el('div', 'cm-meta');
      var line = el('div', 'cm-name', m.name);
      if (m.mine) line.appendChild(el('em', 'cm-badge cm-badge--me', '我'));
      meta.appendChild(line);
      meta.appendChild(el('div', 'cm-time', fmtTime(m.created_at)));
      head.appendChild(meta);
      card.appendChild(head);

      card.appendChild(el('div', 'cm-text', m.content));

      if (m.reply) {
        var rep = el('div', 'cm-reply');
        rep.appendChild(el('div', 'cm-reply-who',
          '站长回复' + (m.replied_at ? ' · ' + fmtTime(m.replied_at) : '')));
        rep.appendChild(el('div', 'cm-reply-body', m.reply));
        card.appendChild(rep);
      }

      box.appendChild(card);
    });
  }

  function loadMessages() {
    var box = $('msgList');
    return api('/messages?vid=' + encodeURIComponent(vid())).then(function (r) {
      if (!r.ok) {
        box.innerHTML = '';
        box.appendChild(el('p', 'cm-empty', r.error || '加载失败，请稍后刷新。'));
        return;
      }
      renderList(r.messages || []);
    });
  }

  function bind() {
    var nick = $('nick');
    try { nick.value = localStorage.getItem(NICK_KEY) || ''; } catch (e) { /* 忽略 */ }

    $('postForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = nick.value.trim();
      var content = $('content').value.trim();
      var contact = $('contact').value.trim();

      if (name.length < 2) { tip($('postMsg'), '昵称至少 2 个字', 'err'); nick.focus(); return; }
      if (content.length < 2) { tip($('postMsg'), '多写几个字吧', 'err'); $('content').focus(); return; }

      $('submitBtn').disabled = true;
      tip($('postMsg'), '提交中…');
      api('/messages', { name: name, content: content, contact: contact, vid: vid() })
        .then(function (r) {
          $('submitBtn').disabled = false;
          if (!r.ok) { tip($('postMsg'), r.error || '发表失败', 'err'); return; }
          try { localStorage.setItem(NICK_KEY, name); } catch (e2) { /* 忽略 */ }
          tip($('postMsg'), '已发表 ✓');
          $('content').value = '';
          $('contact').value = '';
          loadMessages();
        });
    });

    $('reloadBtn').addEventListener('click', function () { loadMessages(); });
  }

  bind();
  loadMessages();
})();
