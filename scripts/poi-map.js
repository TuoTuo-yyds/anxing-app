/* 安星 · 首页地图：POI 联想推荐 / 真实地图数据源 / 实时定位 / 路线入口 */
(function () {
  /* 演示固定起点：湖北美术学院藏龙岛校区（OSM 实测陆地坐标，不再落在汤逊湖水域） */
  var DEFAULT = { lat: 30.3942219, lng: 114.413263 };
  var PHOTON = 'https://photon.komoot.io/api/';
  var NOMINATIM = 'https://nominatim.openstreetmap.org/search';
  var gps = { lat: DEFAULT.lat, lng: DEFAULT.lng, real: false, acc: 0 };
  var map = null, markers = [];
  var state = XA.searchState || { query: '', results: [], open: false };
  XA.searchState = state;
  var CATEGORY = { '酒店': 'hotel', '宾馆': 'hotel', '住宿': 'hotel', '便利店': 'convenience store', '超市': 'supermarket', '商店': 'shop', '公厕': 'toilets', '厕所': 'toilets', '洗手间': 'toilets', '餐厅': 'restaurant', '饭店': 'restaurant', '美食': 'restaurant', '咖啡': 'cafe', '药店': 'pharmacy', '医院': 'hospital', '地铁': 'subway', '公交': 'bus stop', '停车': 'parking', '银行': 'bank' };
  var BRAND = { '汉庭': 'Hanting', '如家': 'Home Inn', '全季': 'Ji Hotel', '锦江之星': 'Jinjiang Inn', '全家': 'FamilyMart', '罗森': 'Lawson', '星巴克': 'Starbucks', '肯德基': 'KFC', '麦当劳': "McDonald's" };

  /* 全部地点均来自真实地图服务（高德官方 API / 百度公开检索 / OSM），
     不再内置任何编造的演示 POI。服务不可用时明确报错，绝不冒充真实结果。 */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function outOfChina(lat, lng) { return lng < 73.66 || lng > 135.05 || lat < 3.86 || lat > 53.55; }
  function transformLat(x, y) {
    var r = -100 + 2 * x + 3 * y + .2 * y * y + .1 * x * y + .2 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3;
    r += (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
    return r;
  }
  function transformLng(x, y) {
    var r = 300 + x + 2 * y + .1 * x * x + .1 * x * y + .1 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3;
    r += (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
    return r;
  }
  function gcj(lat, lng) {
    if (outOfChina(lat, lng)) return [lat, lng];
    var a = 6378245, ee = .006693421622965943, dLat = transformLat(lng - 105, lat - 35), dLng = transformLng(lng - 105, lat - 35);
    var rad = lat / 180 * Math.PI, magic = 1 - ee * Math.sin(rad) * Math.sin(rad), sq = Math.sqrt(magic);
    return [lat + dLat * 180 / ((a * (1 - ee)) / (magic * sq) * Math.PI), lng + dLng * 180 / (a / sq * Math.cos(rad) * Math.PI)];
  }
  function distanceM(a, b, c, d) {
    var r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function fmt(m) { return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; }
  function timedFetch(url, ms) {
    if (typeof AbortController === 'undefined') return fetch(url);
    var ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, ms || 8000);
    return fetch(url, { signal: ctrl.signal }).finally(function () { clearTimeout(timer); });
  }

  /* ---------- 合并后的搜索下拉 ----------
     输入即检索全国真实地点，搜索框下方直接列出「名称 + 地址 + 距离」的结果；
     点任一条直接打开地点详情，不再经过中间的「附近地点」面板。
     这是「搜索栏内容」与「附近地点列表」合并后的唯一结果入口。 */
  var suggestSeq = 0, suggestTimer = null;
  function renderSuggest(q) {
    var box = XA.$('#poiSuggest'); if (!box) return;
    q = String(q || '').trim();
    if (!q) { hideSuggest(); return; }
    var seq = ++suggestSeq;
    box.innerHTML = '<div class="poi-group">正在全国真实地图中查找「' + esc(q) + '」…</div>';
    box.classList.add('open');
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(function () {
      searchAll(q).then(function (res) {
        if (seq !== suggestSeq) return;
        var list = clean((res.real || []).concat(res.demo || []), 12);
        state.query = q;
        state.results = list;
        state.open = false;                       // 明确不打开「附近地点」面板
        var panel = XA.$('#poiResults'); if (panel) panel.classList.remove('open');
        if (!list.length) {
          box.innerHTML = '<div class="poi-group">没有找到「' + esc(q) + '」</div>' +
            '<div class="poi-suggest-empty">换个更完整的名称试试，例如「藏龙东街地铁站」「广州塔」。</div>';
          return;
        }
        var approx = list.some(function (p) { return p.approx; });
        box.innerHTML = '<div class="poi-group">' +
            (approx ? '真实地点 · 演示精度坐标' : '真实地图地点 · 精确坐标') +
            ' · ' + list.length + ' 个 · 点开即看详情</div>' +
          list.map(function (p, i) {
            return '<button class="poi-sug-item" data-action="poi-direct" data-poi="' + i + '">' +
              ic('pin') + '<span><b>' + esc(p.name) + '</b><small>' +
              esc(p.address || '真实地图收录地点') + '</small></span>' +
              '<em>' + fmt(p.dist) + '</em></button>';
          }).join('');
        box.classList.add('open');
        drawMarkers();
        if (map && markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(.35), { maxZoom: 16 });
      }).catch(function () {
        if (seq !== suggestSeq) return;
        box.innerHTML = '<div class="poi-group">地点服务暂时不可用</div>' +
          '<div class="poi-suggest-empty">请检查网络后重试。</div>';
      });
    }, 260);
  }
  function hideSuggest() { suggestSeq++; var b = XA.$('#poiSuggest'); if (b) b.classList.remove('open'); }

  /* ---------- 真实地图数据源：Photon(OSM) → Nominatim(OSM) ---------- */
  function terms(q) {
    var out = [], hasBrand = false;
    function add(v) { if (v && out.indexOf(v) < 0) out.push(v); }
    add(q);
    Object.keys(BRAND).forEach(function (k) { if (q.indexOf(k) >= 0) { add(BRAND[k]); hasBrand = true; } });
    if (!hasBrand) Object.keys(CATEGORY).forEach(function (k) { if (q.indexOf(k) >= 0) add(CATEGORY[k]); });
    return out.slice(0, 2);
  }
  function query(term, radius) {
    var dLat = radius / 111320, dLng = radius / (111320 * Math.cos(gps.lat * Math.PI / 180));
    var bbox = [gps.lng - dLng, gps.lat - dLat, gps.lng + dLng, gps.lat + dLat].join(',');
    var url = PHOTON + '?q=' + encodeURIComponent(term) + '&limit=40&bbox=' + bbox + '&lat=' + gps.lat + '&lon=' + gps.lng;
    return timedFetch(url, 8000).then(function (r) { if (!r.ok) throw new Error('搜索服务暂不可用'); return r.json(); }).then(function (d) {
      return (d.features || []).map(function (f) {
        var p = f.properties || {}, c = f.geometry.coordinates;
        return { name: p.name || p.street || '未命名地点', lat: c[1], lng: c[0], address: [p.district, p.street, p.housenumber].filter(Boolean).join('') || [p.city, p.state].filter(Boolean).join(' · '), category: p.osm_value || '地点', dist: distanceM(gps.lat, gps.lng, c[1], c[0]), demo: false };
      }).filter(function (p) { return p.dist <= radius; }).sort(function (a, b) { return a.dist - b.dist; });
    });
  }
  function searchTerms(q, radius) {
    var list = terms(q);
    function next(i) {
      if (i >= list.length) return Promise.resolve([]);
      return query(list[i], radius).then(function (r) { return r.length ? r : next(i + 1); }).catch(function () { return next(i + 1); });
    }
    return next(0);
  }
  function nominatim(q) {
    var r = 5000, dLat = r / 111320, dLng = r / (111320 * Math.cos(gps.lat * Math.PI / 180));
    var vb = [gps.lng - dLng, gps.lat + dLat, gps.lng + dLng, gps.lat - dLat].join(',');
    var url = NOMINATIM + '?format=json&limit=12&addressdetails=1&bounded=1&viewbox=' + vb + '&q=' + encodeURIComponent(terms(q)[0] || q);
    return timedFetch(url, 8000).then(function (res) { if (!res.ok) throw new Error('no'); return res.json(); }).then(function (d) {
      return (d || []).map(function (f) {
        var lat = parseFloat(f.lat), lng = parseFloat(f.lon), a = f.address || {};
        return { name: f.name || (f.display_name || '').split(',')[0], lat: lat, lng: lng, address: [a.road, a.suburb, a.city].filter(Boolean).join(' · '), category: f.type || '地点', dist: distanceM(gps.lat, gps.lng, lat, lng), demo: false };
      }).filter(function (p) { return isFinite(p.lat) && isFinite(p.lng); }).sort(function (a, b) { return a.dist - b.dist; });
    }).catch(function () { return []; });
  }
  /* ---------- 真实地点检索链 ----------
     1) 已配置高德 Key：官方 Web 服务，全国 POI，米级精确坐标（GCJ02→WGS84）
     2) 未配置 Key：百度网页版公开检索（JSONP），同样全国真实 POI，坐标为演示精度
     3) 两条链路都失败：明确报错，不再用编造地点冒充真实结果
     数据一律来自真实地图服务，用户搜到哪个地方就是哪个地方。 */
  /* 清洗：过滤无名称/无坐标/重复项，保证列表里每一条都是可定位的真实地点 */
  function clean(list, limit) {
    var seen = {};
    return (list || []).filter(function (p) {
      if (!p || !p.name || String(p.name).trim() === '' || String(p.name) === 'undefined') return false;
      if (!isFinite(p.lat) || !isFinite(p.lng) || (!p.lat && !p.lng)) return false;
      var k = p.name + '|' + (+p.lat).toFixed(4) + ',' + (+p.lng).toFixed(4);
      if (seen[k]) return false; seen[k] = 1; return true;
    }).slice(0, limit || 12);
  }
  function searchAll(q) {
    var origin = { lat: gps.lat, lng: gps.lng };
    var precise = !!(XA.Geo && XA.Geo.hasKey());
    var primary = precise
      ? XA.Geo.search(q, { origin: origin, limit: 20 }).catch(function () { return []; })
      : Promise.resolve([]);
    return primary.then(function (list) {
      var a = clean(list, 12);
      if (a.length) return { real: a, demo: [], precise: true };
      // 降级到免 Key 的全国真实 POI 源
      return XA.GeoFallback.search(q, { origin: origin }).then(function (b) {
        var c = clean(b, 12);
        if (c.length) return { real: c, demo: [], precise: false };
        // 再尝试全球 OSM（覆盖境外/英文地名）
        return searchTerms(q, 50000).then(function (o) { return o || []; }).catch(function () { return []; })
          .then(function (o) { return { real: clean(o, 12), demo: [], precise: false, osm: true }; });
      });
    });
  }

  function renderResults(q) {
    var panel = XA.$('#poiResults'), list = XA.$('#poiList');
    if (!panel || !list) return;
    panel.classList.add('open'); state.open = true;
    var total = state.results.length;
    XA.$('#poiTitle').textContent = q + ' · ' + (total ? total + ' 个附近地点' : '搜索结果');
    if (!total) {
      list.innerHTML = '<div class="poi-empty">暂无附近地点，换个关键词试试。</div>';
      return;
    }
    function item(p, i) {
      return '<button class="poi-item" data-action="poi-detail" data-poi="' + i + '"><span class="poi-index">' + (i + 1) + '</span>' +
        '<span><b>' + esc(p.name) + '</b><small>' + esc(p.address || '公开地图收录地点') + '</small></span><em>' + fmt(p.dist) + '</em></button>';
    }
    var isApprox = state.results.some(function (p) { return p.approx; });
    var label = isApprox ? '真实地点 · 演示精度坐标（配置地图 Key 后为米级）' : '真实地图地点 · 精确坐标';
    list.innerHTML = '<div class="poi-group">' + label + ' · ' + state.results.length + ' 个</div>' +
      state.results.map(function (p, i) { return item(p, i); }).join('');
  }
  function clearMarkers() {
    if (!map) return;
    markers.forEach(function (m) { map.removeLayer(m); }); markers = [];
  }
  function drawMarkers() {
    clearMarkers(); if (!map) return;
    state.results.forEach(function (p, i) {
      var m = L.circleMarker(gcj(p.lat, p.lng), { radius: 8, color: '#0b1420', weight: 2.5, fillColor: p.demo ? '#ffc46b' : '#ffffff', fillOpacity: 1 }).addTo(map);
      m.bindTooltip(esc(p.name), { direction: 'top', offset: [0, -8], className: 'poi-tooltip' });
      m.on('click', function () { openDetail(i); });
      markers.push(m);
    });
  }
  /* 点「搜索」或按回车：结果仍只出现在搜索框下方的下拉里，不再弹「附近地点」面板 */
  function doSearch(q) {
    q = String(q || '').trim();
    if (!q) { XA.toast('请先输入地点名称，再点搜索'); var i0 = XA.$('#homeSearchInput'); if (i0) i0.focus(); return; }
    var input = XA.$('#homeSearchInput'); if (input) input.value = q;
    renderSuggest(q);
  }
  function runSearch(q) { doSearch(q); }   // 兼容旧调用，统一走合并后的下拉
  function openDetail(i) {
    var p = state.results[i]; if (!p) return;
    var src = p.approx ? '真实地点 · 演示精度坐标' : '真实地点 · 精确坐标';
    XA.openSheet('<h3>' + esc(p.name) + '</h3><div class="sheet-sub">' + src + ' · 距你 ' + fmt(p.dist) + '</div>' +
      /* 纯资料展示：无卡片、无边框、无点击态，与下方操作按钮明确区分 */
      '<dl class="poi-facts">' +
        '<div class="poi-fact"><dt>地址</dt><dd>' + esc(p.address || '地图暂未提供详细地址') + '</dd></div>' +
        '<div class="poi-fact"><dt>类别</dt><dd>' + esc(p.category || '地点') + '</dd></div>' +
        '<div class="poi-fact"><dt>坐标</dt><dd class="poi-coord">' + p.lat.toFixed(6) + ', ' + p.lng.toFixed(6) + '<span>WGS84</span></dd></div>' +
      '</dl>' +
      '<p class="poi-facts-note">选择路线后可查看夜间安全评分与照明信息</p>' +
      '<button class="primary-btn" data-action="navigate-poi" data-poi="' + i + '">选择路线并导航</button>' +
      '<button class="ghost-btn" data-action="locate-poi" data-poi="' + i + '">在地图中定位</button>');
  }
  /* 定位按钮：申请位置权限；授权后回到真实位置，未授权时保持演示起点 */
  function recenter() {
    if (XA.startLiveLocation) XA.startLiveLocation(false);
    var p = XA.position || DEFAULT;
    var c = gcj(p.real ? p.lat : DEFAULT.lat, p.real ? p.lng : DEFAULT.lng);
    if (map) map.setView(c, 16, { animate: true });
    XA.toast(p.real ? '已回到你的实时位置' : '已回到演示起点 · 湖北美术学院藏龙岛校区');
  }
  function closeSearch() {
    state.open = false; clearMarkers(); hideSuggest();
    var p = XA.$('#poiResults'); if (p) p.classList.remove('open');
  }
  function focusSearch() {
    XA.go('home');
    setTimeout(function () { var i = XA.$('#homeSearchInput'); if (i) { i.focus(); renderSuggest(i.value); } }, 120);
  }
  /* ---------- 功能引导：星宝聚光灯（全新设计） ----------
     真实界面变暗 + 聚光灯圈出目标 + 吉祥物气泡讲解 + 下一步，
     取代原先的模拟小屏教程。 */
  var NG_STEPS = [
    { sel: '.home-search', title: '先搜一搜，去哪儿都方便',
      desc: '输入地点或品牌，下方直接列出真实地点和距离。点一条就能看详情、规划路线。', pos: 'below' },
    { sel: '.nearby-chip', title: '看看谁在你附近',
      desc: '这里展示同路段的夜行伙伴与守护资源，夜里赶路也能知道身边有人。', pos: 'above' },
    { sel: '.tab[data-tab="entertainment"]', title: '夜路有「伴行」',
      desc: '切到伴行，音乐和听书陪你走完这段路，声音不会挡住任何安全操作。', pos: 'above' },
    { sel: '.sos-tab', title: '紧急时一键求救',
      desc: '有点不安先共享实时位置；真遇到危险再进 SOS，确认后还有可取消的倒计时。', pos: 'above' },
    { sel: '.tab[data-tab="community"]', title: '来社区聊聊夜行',
      desc: '看看大家的路线经验与安全提醒，觉得有用的先收藏，路上别边走边操作。', pos: 'above' },
    { sel: '.tab[data-tab="profile"]', title: '你的守护都在「我的」',
      desc: '紧急联系人、夜行记录、使用指南和设置都集中在这里，随时找得到。', pos: 'above' }
  ];
  var NG_MASCOT = '<svg class="ng-mascot-svg" viewBox="0 0 64 64" aria-hidden="true">' +
    '<defs><linearGradient id="ngStarG" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#fff6c4"/><stop offset=".55" stop-color="#ffdc55"/><stop offset="1" stop-color="#ffab2e"/>' +
    '</linearGradient></defs>' +
    '<path d="M32 4 L39 22 L59 23 L43 36 L48 55 L32 44 L16 55 L21 36 L5 23 L25 22 Z" fill="url(#ngStarG)" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<ellipse cx="25.5" cy="30" rx="2.5" ry="3.2" fill="#39280e"/>' +
    '<ellipse cx="38.5" cy="30" rx="2.5" ry="3.2" fill="#39280e"/>' +
    '<path d="M27.5 36.5 Q32 41 36.5 36.5" fill="none" stroke="#39280e" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="19" cy="35" r="3" fill="#ff8b8b" opacity=".55"/>' +
    '<circle cx="45" cy="35" r="3" fill="#ff8b8b" opacity=".55"/>' +
    '</svg>';
  function ngOpen() {
    XA.guideShown = true;
    var hint = XA.$('#guideHint'); if (hint) hint.classList.add('is-hidden');
    var phone = XA.$('#phone'); if (!phone) return;
    var old = XA.$('#ngLayer'); if (old) old.remove();
    var active = XA.$('.screen.active');
    if (!active || active.dataset.screen !== 'home') XA.go('home');
    phone.insertAdjacentHTML('beforeend',
      '<div class="ng-layer" id="ngLayer">' +
        '<div class="ng-hole" id="ngHole"></div>' +
        '<div class="ng-arrow" id="ngArrow"></div>' +
        '<div class="ng-bubble" id="ngBubble">' +
          '<div class="ng-mascot">' + NG_MASCOT + '</div>' +
          '<div class="ng-body"><span class="ng-count" id="ngCount"></span>' +
          '<h3 id="ngTitle"></h3><p id="ngDesc"></p>' +
          '<button class="ng-next" data-action="ng-next" id="ngNext">下一步</button></div>' +
        '</div>' +
        '<div class="ng-dots" id="ngDots"></div>' +
        '<button class="ng-skip" data-action="ng-skip">跳过引导</button>' +
      '</div>');
    XA.ngStep = 0;
    ngRender();
    if (XA._ngResize) window.removeEventListener('resize', XA._ngResize);
    XA._ngResize = function () { ngRender(); };
    window.addEventListener('resize', XA._ngResize);
  }
  function ngRender() {
    var s = NG_STEPS[XA.ngStep]; if (!s) return ngClose();
    var phone = XA.$('#phone'), hole = XA.$('#ngHole'), bubble = XA.$('#ngBubble'), arrow = XA.$('#ngArrow');
    if (!phone || !hole || !bubble || !arrow) return;
    var target = XA.$(s.sel);
    if (!target) { XA.ngStep++; return ngRender(); }
    var pr = phone.getBoundingClientRect(), tr = target.getBoundingClientRect();
    var round = /sos-tab|\.tab\[/.test(s.sel);
    var pad = round ? 9 : 6;
    var l = tr.left - pr.left - pad, t = tr.top - pr.top - pad;
    var w = tr.width + pad * 2, h = tr.height + pad * 2;
    hole.style.left = l + 'px'; hole.style.top = t + 'px';
    hole.style.width = w + 'px'; hole.style.height = h + 'px';
    hole.style.borderRadius = round ? '50%' : (getComputedStyle(target).borderRadius || '16px');
    var count = XA.$('#ngCount'), title = XA.$('#ngTitle'), desc = XA.$('#ngDesc'), next = XA.$('#ngNext');
    if (count) count.textContent = (XA.ngStep + 1) + ' / ' + NG_STEPS.length;
    if (title) title.textContent = s.title;
    if (desc) desc.textContent = s.desc;
    if (next) next.textContent = XA.ngStep === NG_STEPS.length - 1 ? '开始体验' : '下一步';
    var dots = XA.$('#ngDots');
    if (dots) {
      var d = '';
      for (var i = 0; i < NG_STEPS.length; i++) d += '<i' + (i === XA.ngStep ? ' class="on"' : '') + '></i>';
      dots.innerHTML = d;
    }
    var bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    var cx = l + w / 2;
    var bl = Math.max(10, Math.min(cx - bw / 2, pr.width - bw - 10));
    var bt = s.pos === 'below' ? t + h + 16 : t - bh - 16;
    if (bt < 10) bt = t + h + 16;
    if (bt + bh > pr.height - 10) bt = t - bh - 16;
    bubble.style.left = bl + 'px'; bubble.style.top = bt + 'px';
    var above = bt < t;
    arrow.style.left = cx + 'px';
    arrow.style.top = (above ? bt + bh : bt) + 'px';
    arrow.className = 'ng-arrow ' + (above ? 'down' : 'up');
  }
  function ngClose() {
    var l = XA.$('#ngLayer'); if (l) l.remove();
    if (XA._ngResize) { window.removeEventListener('resize', XA._ngResize); XA._ngResize = null; }
    if (XA.dismissGuideHint) XA.dismissGuideHint();
  }

  /* 实时定位由 legacy.js 统一发布；poi-map 只订阅，避免多个 watcher 抢定位 */
  XA.onPositionChange = function (p) {
    /* 实时坐标仅用于搜索中心 / SOS 位置共享，不移动武汉演示地图视角与标记 */
    gps = { lat: p.lat, lng: p.lng, real: !!p.real, acc: p.acc || 0 };
  };
  function init() {
    var el = XA.$('#homeMap'); if (!el) return;
    map = el._xaMap || null;
    if (map) { XA.settings.follow = false; setTimeout(function () { map.invalidateSize(); }, 200); }
    if (XA.position && XA.position.real) XA.onPositionChange(XA.position);
    /* 恢复页面状态只重画地图标记，绝不重新弹出「附近地点」面板 */
    if (state.results.length) drawMarkers();
    var panel = XA.$('#poiResults'); if (panel) panel.classList.remove('open');
    /* 引导改由 legacy.js 在登录完成后给出非阻断提示，由用户主动打开，这里不再定时强弹 */
  }
  XA.actions.search = focusSearch;
  XA.actions['open-poi-map'] = focusSearch;
  XA.actions['focus-search'] = focusSearch;
  XA.actions['do-search'] = function () { var i = XA.$('#homeSearchInput'); doSearch(i ? i.value : ''); };
  XA.actions['search-category'] = function (el) { doSearch(el.dataset.category); };
  XA.actions['poi-suggest'] = function (el) { var i = XA.$('#homeSearchInput'); if (i) i.value = el.dataset.q; doSearch(el.dataset.q); };
  XA.actions['close-search'] = closeSearch;
  /* 下拉里的地点：一步直达详情弹层（跳过中间的「附近地点」结果面板） */
  XA.actions['poi-direct'] = function (el) {
    var i = +el.dataset.poi;
    if (!state.results[i]) return;
    hideSuggest();                 // 关闭下拉，避免遮住详情弹层
    openDetail(i);
  };
  XA.actions['poi-detail'] = function (el) { openDetail(+el.dataset.poi); };
  XA.actions['locate-poi'] = function (el) { var p = state.results[+el.dataset.poi]; if (p && map) { XA.closeModal(); map.setView(gcj(p.lat, p.lng), 18); XA.toast('已定位到 ' + p.name); } };
  XA.actions['navigate-poi'] = function (el) {
    var p = state.results[+el.dataset.poi]; if (!p) return;
    XA.closeModal();
    XA.setDestination(p.name, { name: p.name, lat: p.lat, lng: p.lng });
    XA.go('route');
    XA.toast('目的地已设置 · 点击【开始导航】出发');
  };
  XA.actions.recenter = recenter;
  XA.actions['open-guide'] = ngOpen;
  XA.actions['skip-guide'] = ngClose;
  XA.actions['next-guide'] = function () {
    if (XA.ngStep < NG_STEPS.length - 1) { XA.ngStep++; ngRender(); }
    else ngClose();
  };
  var ROUTE_INFO = { A: ['栗庙路主线', '92', '86%', '12 处', '+3 分钟'], B: ['藏龙支路捷径', '78', '61%', '8 处', '+0 分钟'], C: ['藏龙大道夜市', '64', '43%', '5 处', '-3 分钟'] };
  XA.actions['route-detail'] = function (el) {
    var k = el && el.dataset.route ? el.dataset.route : 'A';
    var info = ROUTE_INFO[k] || ROUTE_INFO.A;
    XA.selectRoute(k);
    XA.openSheet('<h3>路线 ' + k + ' · ' + info[0] + '</h3><div class="sheet-sub">安全分 ' + info[1] + ' · 路灯 ' + info[2] + ' · 监控 ' + info[3] + ' · 额外耗时 ' + info[4] + '</div>' +
      '<div class="option-row">' + ic('shield') + '<span><b>安全系数 ' + info[1] + '</b><small>路灯、监控与人流加权计算</small></span></div>' +
      '<div class="option-row">' + ic('warning') + '<span><b>风险提示</b><small>出发前请再次观察现场环境，路况可能变化</small></span></div>' +
      '<button class="primary-btn" data-action="start-nav">' + ic('navigation') + '开始导航</button>');
  };
  var inputInit = function () {
    var i = XA.$('#homeSearchInput'); if (!i) return;
    var timer = null;
    i.addEventListener('input', function () {
      clearTimeout(timer);
      var v = i.value;
      if (!String(v || '').trim()) { hideSuggest(); return; }   // 清空立即隐藏，不再弹出默认推荐
      timer = setTimeout(function () { renderSuggest(v); }, 160); // 输入停顿后再联想，避免触发过早
    });
    i.addEventListener('focus', function () { if (String(i.value || '').trim()) renderSuggest(i.value); });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSearch(i.value); if (e.key === 'Escape') hideSuggest(); });
    document.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('#poiSuggest') && !e.target.closest('#homeSearch')) hideSuggest();
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); inputInit(); }); else { init(); inputInit(); }
})();
