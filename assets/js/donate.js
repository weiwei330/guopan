/* 捐赠 / 定制镜像页：登录注册 + 定制登记 + 复制邮箱与模板 */
(function () {
  'use strict';

  var state = { user: null };

  function $(id) { return document.getElementById(id); }

  function api(path, body) {
    var opt = { headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
    if (body) { opt.method = 'POST'; opt.body = JSON.stringify(body); }
    return fetch('/api' + path, opt).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: '服务返回异常（' + r.status + '）' }; });
    });
  }

  function tip(el, text, kind) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'cm-msg' + (text ? ' is-show' : '') + (kind === 'err' ? ' is-err' : '');
  }

  function renderAuth() {
    var logged = !!state.user;
    var auth = $('dnAuth');
    var card = $('dnFormCard');
    if (!auth || !card) return;
    auth.classList.toggle('is-hide', logged);
    card.classList.toggle('is-hide', !logged);
    if (logged) {
      $('dnWho').textContent = state.user.username;
      var mail = document.querySelector('#dnForm input[name=email]');
      if (mail && !mail.value && state.user.email) mail.value = state.user.email;
    }
  }

  function loadMe() {
    return api('/me').then(function (r) {
      state.user = (r && r.user) || null;
      renderAuth();
    });
  }

  function bindTabs() {
    var tabs = document.querySelectorAll('#dnAuth .cm-tab');
    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener('click', function () {
        Array.prototype.forEach.call(tabs, function (x) { x.classList.remove('is-on'); });
        t.classList.add('is-on');
        var isLogin = t.dataset.tab === 'login';
        $('dnLoginForm').classList.toggle('is-hide', !isLogin);
        $('dnRegForm').classList.toggle('is-hide', isLogin);
        tip($('dnAuthMsg'), '');
      });
    });
  }

  function bindAuth() {
    $('dnLoginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      tip($('dnAuthMsg'), '登录中…');
      api('/login', { account: f.account.value.trim(), password: f.password.value }).then(function (r) {
        if (!r.ok) { tip($('dnAuthMsg'), r.error || '登录失败', 'err'); return; }
        state.user = r.user;
        f.reset();
        tip($('dnAuthMsg'), '');
        renderAuth();
      });
    });

    $('dnRegForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      tip($('dnAuthMsg'), '提交中…');
      api('/register', {
        username: f.username.value.trim(),
        email: f.email.value.trim(),
        password: f.password.value
      }).then(function (r) {
        if (!r.ok) { tip($('dnAuthMsg'), r.error || '注册失败', 'err'); return; }
        state.user = r.user;
        f.reset();
        tip($('dnAuthMsg'), '');
        renderAuth();
        tip($('dnMsg'), '账号已创建，填好下面的定制信息就能提交。');
      });
    });

    $('dnLogout').addEventListener('click', function () {
      api('/logout', {}).then(function () {
        state.user = null;
        renderAuth();
      });
    });
  }

  function bindDonate() {
    var form = $('dnForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('dnSubmit');
      btn.disabled = true;
      tip($('dnMsg'), '提交中…');
      api('/donations', {
        version: form.version.value.trim(),
        model: form.model.value.trim(),
        amount: form.amount.value.trim(),
        email: form.email.value.trim(),
        note: form.note.value.trim()
      }).then(function (r) {
        btn.disabled = false;
        if (!r.ok) {
          if (/登录/.test(r.error || '')) {
            state.user = null;
            renderAuth();
            tip($('dnAuthMsg'), '登录状态已过期，请重新登录', 'err');
          }
          tip($('dnMsg'), r.error || '提交失败', 'err');
          return;
        }
        form.reset();
        tip($('dnMsg'), '已登记 ✓ 内容已同步到留言板，付款截图记得发到邮箱。');
        var link = document.createElement('a');
        link.href = '../community.html';
        link.textContent = '去留言板看看';
        link.style.marginLeft = '8px';
        $('dnMsg').appendChild(link);
      });
    });
  }

  function copyText(text, btn, label) {
    var old = btn.textContent;
    function done() {
      btn.textContent = '已复制 ✓';
      setTimeout(function () { btn.textContent = old || label; }, 1400);
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { done(); return; }
    } catch (err) {}
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(done, function () {});
    }
  }

  function bindCopy() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-copy],[data-copy-tpl]') : null;
      if (!btn) return;
      var single = btn.getAttribute('data-copy');
      if (single) { copyText(single, btn, '复制邮箱'); return; }
      var box = $(btn.getAttribute('data-copy-tpl'));
      if (box) copyText(box.textContent, btn, '复制模板');
    });
  }

  // 从引导版页面带过来的版本号：donate.html?ver=macOS%20Ventura
  function prefillVersion() {
    var m = /[?&]ver=([^&]+)/.exec(location.search);
    if (!m) return;
    var v = decodeURIComponent(m[1].replace(/\+/g, ' '));
    var input = document.querySelector('#dnForm input[name=version]');
    if (input && !input.value) input.value = v;
  }

  loadMe().then(function () {
    bindTabs(); bindAuth(); bindDonate(); bindCopy(); prefillVersion();
  });
})();
