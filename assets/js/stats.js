/* 站点数据：今日访问 / 累计访问 / 当前在线 / 注册会员
 *
 * 每次页面加载打一次点（POST /api/stats/hit），接口顺带把最新数字返回，
 * 所以全站只需要 1 个请求。元素用 [data-stat="total|today|online|users"] 占位，
 * 页面里出现几处就填几处（顶栏胶囊 + 首页深色条）。
 */
(function () {
  'use strict';

  var VID_KEY = 'gp-vid';

  function visitorId() {
    try {
      var v = localStorage.getItem(VID_KEY);
      if (!v) {
        v = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(VID_KEY, v);
      }
      return v;
    } catch (e) {
      return '';
    }
  }

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function hideEmptyUsers(data) {
    // 纯静态版没有注册入口，会员数恒为 0：与其显示 0，不如整格收起来
    if (!('users' in data) || data.users > 0) return;
    var nodes = document.querySelectorAll('[data-stat="users"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var box = el.closest ? el.closest('.tstat, .statbar__cell') : null;
      (box || el).style.display = 'none';
    }
  }

  function paint(data) {
    if (!data) return;
    hideEmptyUsers(data);
    var map = {
      total: data.total,
      today: data.today,
      online: data.online,
      users: data.users
    };
    var nodes = document.querySelectorAll('[data-stat]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var v = map[el.getAttribute('data-stat')];
      if (typeof v === 'number') {
        el.textContent = fmt(v);
        el.classList.add('is-on');
      }
    }
    var boxes = ['topStats', 'statBar'];
    for (var j = 0; j < boxes.length; j++) {
      var box = document.getElementById(boxes[j]);
      if (box) box.hidden = false;
    }
  }

  function onFail() {
    // 后端没上线时不要把空壳留在页面上
    var ids = ['topStats', 'statBar'];
    for (var i = 0; i < ids.length; i++) {
      var n = document.getElementById(ids[i]);
      if (n) n.parentNode && n.parentNode.removeChild(n);
    }
  }

  function load() {
    var body = JSON.stringify({ vid: visitorId(), path: location.pathname });
    fetch('/api/stats/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive: true,
      body: body
    })
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then(function (j) {
        if (j && j.ok) paint(j); else onFail();
      })
      .catch(onFail);

    // 在线数会变，页面停留超过 90 秒就悄悄刷一次（只读，不重复计数）
    setInterval(function () {
      fetch('/api/stats?live=1', { credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) paint(j); })
        .catch(function () {});
    }, 90000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
