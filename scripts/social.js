/* ============================================================
   安星 APP · 真实社交模块（社区动态 + 好友 + 聊天）
   后端：Supabase（账号 / PostgreSQL / Realtime / Storage）
   - 手机号+密码注册登录，一次登录持久免登
   - 论坛式发帖（文字+图片）、点赞、评论，跨设备真实可见
   - 按账号搜好友 → 请求 → 同意 → 互为好友 → 实时私聊
   注意：此文件在 app.js 之前加载，XA_SCREENS 必须在 init() 前注册完成。
   ============================================================ */
(function () {
  'use strict';

  var URL = 'https://ndhpbvrtwwoooqhmuhui.supabase.co';
  var KEY = 'sb_publishable_RJ3xA5XLJ-rRumXzIbNO2Q_KDgU0dUD';
  var sb = null;
  var me = null;            /* { id, phone, nickname, avatar_color } */
  var authBusy = false;
  var feedCache = null;
  var friendsCache = null;
  var reqsCache = null;
  var chatWith = null;
  var chatCache = [];
  var realtime = null;
  /* 同步恢复登录态：登录门在 DOMContentLoaded 时就要判断是否已绑定账号 */
  try {
    var cachedMe = localStorage.getItem('anxing_social_me');
    if (cachedMe) me = JSON.parse(cachedMe);
  } catch (e) {}

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function when(ts) {
    var d = new Date(ts);
    var diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return '刚刚';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前';
    if (diff < 604800) return Math.floor(diff / 86400) + ' 天前';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function hhmm(ts) {
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function phoneToEmail(phone) { return String(phone).replace(/\D/g, '') + '@anxing.app'; }
  function avatar(name, color) {
    return '<span class="sc-avatar" style="background:' + esc(color || '#7ff0d4') + '">' + esc((name || '安').charAt(0)) + '</span>';
  }
  function toast(msg, kind) {
    if (window.XA && XA.toast) XA.toast(msg, kind || 'info');
    else { var t = document.createElement('div'); t.className = 'sc-toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3000); }
  }
  function byId(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Supabase 初始化 ---------- */
  function initSb() {
    if (sb) return sb;
    if (!window.supabase) return null;
    sb = window.supabase.createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'anxing_social_auth' },
      realtime: { params: { eventsPerSecond: 12 } }
    });
    return sb;
  }

  /* ---------- 账号 ---------- */
  function loadMe() {
    var raw = null;
    try { raw = localStorage.getItem('anxing_social_me'); } catch (e) {}
    if (raw) { try { me = JSON.parse(raw); } catch (e) { me = null; } }
    return sb.auth.getUser().then(function (res) {
      if (res.data && res.data.user) {
        var u = res.data.user;
        me = {
          id: u.id,
          phone: (u.user_metadata && u.user_metadata.phone) || (u.email || '').split('@')[0],
          nickname: (u.user_metadata && u.user_metadata.nickname) || '安星用户',
          avatar_color: (u.user_metadata && u.user_metadata.avatar_color) || '#7ff0d4'
        };
        try { localStorage.setItem('anxing_social_me', JSON.stringify(me)); } catch (e) {}
        syncLegacyAccount();
        return me;
      }
      me = null;
      try { localStorage.removeItem('anxing_social_me'); } catch (e) {}
      return null;
    }).catch(function () { return me; });
  }

  function signUp(phone, password, nickname) {
    phone = String(phone || '').replace(/\D/g, '');
    if (!/^1\d{10}$/.test(phone)) { toast('请输入 11 位手机号', 'warn'); return Promise.reject('badphone'); }
    if (!password || password.length < 6) { toast('密码至少 6 位', 'warn'); return Promise.reject('badpass'); }
    authBusy = true;
    return sb.auth.signUp({
      email: phoneToEmail(phone), password: password,
      options: { data: { phone: phone, nickname: nickname || ('安星用户' + phone.slice(-4)), avatar_color: '#7ff0d4' } }
    }).then(function (res) {
      authBusy = false;
      if (res.error) { toast('注册失败：' + res.error.message, 'warn'); throw res.error; }
      toast('注册成功 · 已自动登录', 'success');
      return loadMe();
    }).catch(function (e) { authBusy = false; throw e; });
  }

  function signIn(phone, password) {
    phone = String(phone || '').replace(/\D/g, '');
    if (!/^1\d{10}$/.test(phone)) { toast('请输入 11 位手机号', 'warn'); return Promise.reject('badphone'); }
    authBusy = true;
    return sb.auth.signInWithPassword({ email: phoneToEmail(phone), password: password })
      .then(function (res) {
        authBusy = false;
        if (res.error) { toast('登录失败：手机号或密码不正确', 'warn'); throw res.error; }
        toast('登录成功', 'success');
        return loadMe();
      }).catch(function (e) { authBusy = false; throw e; });
  }

  /* 首次登录门第二步：用已验证手机号 + 昵称 + 密码建立社交账号
     已注册过该手机号则用密码直接登录，保证一次完成绑定，社区免登录 */
  function bindFromLogin(phone, nickname, password) {
    if (!sb) return Promise.reject(new Error('云服务尚未就绪，请稍后再试'));
    phone = String(phone || '').replace(/\D/g, '');
    if (!/^1\d{10}$/.test(phone)) return Promise.reject(new Error('手机号无效'));
    if (!password || password.length < 6) return Promise.reject(new Error('密码至少 6 位'));
    var meta = { phone: phone, nickname: nickname || ('安星用户' + phone.slice(-4)), avatar_color: '#7ff0d4' };
    return sb.auth.signUp({
      email: phoneToEmail(phone), password: password, options: { data: meta }
    }).then(function (res) {
      if (!res.error) return res;
      if (/already|registered|exists|duplicate/i.test(res.error.message || '')) {
        return sb.auth.signInWithPassword({ email: phoneToEmail(phone), password: password })
          .then(function (r2) {
            if (r2.error) throw new Error('该手机号已注册，但密码不正确');
            return sb.auth.updateUser({ data: meta }).then(function () { return r2; }, function () { return r2; });
          });
      }
      throw new Error(res.error.message);
    }).then(function () { return loadMe(); }).then(function (m) {
      if (!m) throw new Error('账号创建失败，请重试');
      syncLegacyAccount();
      renderAccount();
      fetchPosts(); fetchFriends(); startRealtime();
      return m;
    });
  }

  function signOut() {
    if (!sb) return;
    sb.auth.signOut().then(function () {
      me = null; feedCache = friendsCache = reqsCache = null;
      try { localStorage.removeItem('anxing_social_me'); } catch (e) {}
      toast('已退出社交账号', 'info');
      renderAccount();
    });
  }

  /* ---------- 登录/注册弹层 ---------- */
  function authSheet(mode) {
    var reg = mode === 'register';
    var savedPhone = '';
    try {
      savedPhone = localStorage.getItem('anxing_social_phone') ||
        (window.XA && XA.account && XA.account.loggedIn ? XA.account.phone : '') || '';
    } catch (e) {}
    XA.openSheet(
      '<h3>' + (reg ? '注册安星社交账号' : '登录安星社交账号') + '</h3>' +
      '<div class="sheet-sub">' + (reg ? '手机号+密码即可 · 无需实名认证' : '登录后发帖、加好友、聊天') + '</div>' +
      '<div class="form-row"><label>手机号</label><input id="scPhone" maxlength="11" inputmode="numeric" placeholder="11 位手机号" value="' + esc(savedPhone) + '"></div>' +
      (reg ? '<div class="form-row"><label>昵称</label><input id="scNick" maxlength="16" placeholder="别人看到的名字"></div>' : '') +
      '<div class="form-row"><label>密码</label><input id="scPass" type="password" placeholder="至少 6 位"></div>' +
      '<button class="primary-btn" id="scAuthGo">' + (reg ? '注册并登录' : '登录') + '</button>' +
      '<button class="ghost-btn" id="scSwitchAuth" style="width:100%;margin-top:8px">' + (reg ? '已有账号？去登录' : '还没有账号？立即注册') + '</button>' +
      '<p class="sheet-note">账号密码由 Supabase 托管，APP 不保存密码明文。</p>'
    );
    byId('scAuthGo').addEventListener('click', function () {
      var phone = byId('scPhone').value, pass = byId('scPass').value;
      try { localStorage.setItem('anxing_social_phone', phone); } catch (e) {}
      var nick = reg ? (byId('scNick') ? byId('scNick').value : '') : '';
      (reg ? signUp(phone, pass, nick) : signIn(phone, pass)).then(function () {
        XA.closeModal(); renderAccount(); refreshAll();
      }).catch(function () {});
    });
    byId('scSwitchAuth').addEventListener('click', function () {
      try { localStorage.setItem('anxing_social_phone', byId('scPhone').value); } catch (e) {}
      authSheet(reg ? 'login' : 'register');
    });
  }
  function requireAuth(then) {
    if (me) { then(); return; }
    authSheet('login');
  }

  /* ---------- 社区动态 ---------- */
  function fetchPosts() {
    if (!sb || !me) return Promise.resolve([]);
    return sb.from('posts').select('id,author_id,content,image_urls,road,created_at').order('created_at', { ascending: false }).limit(100)
      .then(function (r) {
        if (r.error) { toast('加载动态失败：' + r.error.message, 'warn'); return []; }
        var posts = r.data || [];
        var ids = posts.map(function (p) { return p.author_id; });
        var likesP = sb.from('post_likes').select('post_id,user_id');
        var commentsP = sb.from('comments').select('id,post_id,user_id,content,created_at').order('created_at', { ascending: true });
        var profP = ids.length ? sb.from('profiles').select('id,nickname,avatar_color,phone').in('id', ids) : Promise.resolve({ data: [] });
        return Promise.all([likesP, commentsP, profP]).then(function (rs) {
          var profs = {}; (rs[2].data || []).forEach(function (p) { profs[p.id] = p; });
          var likes = rs[0].data || [], cmts = rs[1].data || [];
          feedCache = posts.map(function (p) {
            return {
              id: p.id, author_id: p.author_id, content: p.content, image_urls: p.image_urls || [],
              road: p.road || '', created_at: p.created_at,
              author: profs[p.author_id] || { nickname: '安星用户', avatar_color: '#7ff0d4', phone: '' },
              likes: likes.filter(function (x) { return x.post_id === p.id; }),
              comments: cmts.filter(function (x) { return x.post_id === p.id; })
            };
          });
          renderFeed();
          return feedCache;
        });
      });
  }

  function renderFeed() {
    var box = byId('scFeedList');
    if (!box) return;
    if (!me) { box.innerHTML = '<div class="sc-empty">登录后可看大家走过的夜路 · <button class="sc-link" data-sc-action="auth">去登录</button></div>'; return; }
    if (!feedCache || !feedCache.length) { box.innerHTML = '<div class="sc-empty">还没有人发布 · 写下你的第一段夜路经历吧</div>'; return; }
    box.innerHTML = feedCache.map(function (p) {
      var liked = p.likes.some(function (l) { return l.user_id === me.id; });
      var imgs = p.image_urls.map(function (u) { return '<img src="' + esc(u) + '" class="sc-post-img" loading="lazy">'; }).join('');
      var cmts = p.comments.slice(-3).map(function (c) {
        return '<div class="sc-cmt"><b>' + esc(c.nickname || '用户') + '</b> ' + esc(c.content) + '</div>';
      }).join('');
      return '<article class="sc-post" data-post="' + p.id + '">' +
        '<div class="sc-post-head">' + avatar(p.author.nickname, p.author.avatar_color) +
          '<div class="sc-post-meta"><b>' + esc(p.author.nickname) + '</b><small>' + when(p.created_at) + (p.road ? ' · ' + esc(p.road) : '') + '</small></div>' +
          (p.author_id === me.id ? '<button class="sc-post-del" data-sc-action="delpost" data-id="' + p.id + '">删除</button>' : '') +
        '</div>' +
        '<div class="sc-post-text">' + esc(p.content) + '</div>' +
        (imgs ? '<div class="sc-post-imgs">' + imgs + '</div>' : '') +
        '<div class="sc-post-bar">' +
          '<button data-sc-action="like" data-id="' + p.id + '" class="' + (liked ? 'on' : '') + '">' + (liked ? '❤️' : '🤍') + ' ' + p.likes.length + '</button>' +
          '<button data-sc-action="cmt" data-id="' + p.id + '">💬 ' + p.comments.length + '</button>' +
          '<button data-sc-action="share" data-id="' + p.id + '">↗ 分享</button>' +
        '</div>' +
        '<div class="sc-cmts" id="scCmts-' + p.id + '">' + cmts + '</div>' +
        '<div class="sc-cmt-input"><input id="scCmt-' + p.id + '" maxlength="200" placeholder="说点什么…"><button data-sc-action="sendcmt" data-id="' + p.id + '">发送</button></div>' +
      '</article>';
    }).join('');
  }

  function publishPost() {
    requireAuth(function () {
      var text = byId('scPostText').value.trim();
      var road = byId('scPostRoad').value.trim();
      var file = byId('scPostImg').files[0];
      if (!text) { toast('写点内容再发布', 'warn'); return; }
      var urls = [];
      var go = function () {
        sb.from('posts').insert({ author_id: me.id, content: text, road: road, image_urls: urls })
          .then(function (r) {
            if (r.error) { toast('发布失败：' + r.error.message, 'warn'); return; }
            byId('scPostText').value = ''; byId('scPostRoad').value = ''; byId('scPostImg').value = '';
            toast('已发布 · 大家都能看到了', 'success');
            fetchPosts();
          });
      };
      if (file) {
        var path = me.id + '/' + Date.now() + '-' + file.name.replace(/[^\w.\-]/g, '_');
        sb.storage.from('post-images').upload(path, file, { contentType: file.type, upsert: false }).then(function (r) {
          if (r.error) { toast('图片上传失败：' + r.error.message, 'warn'); return; }
          urls.push(sb.storage.from('post-images').getPublicUrl(path).data.publicUrl);
          go();
        });
      } else go();
    });
  }

  function toggleLike(id) {
    requireAuth(function () {
      var p = feedCache.filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      var mine = p.likes.filter(function (l) { return l.user_id === me.id; })[0];
      if (mine) {
        sb.from('post_likes').delete().eq('post_id', id).eq('user_id', me.id).then(function () { fetchPosts(); });
      } else {
        sb.from('post_likes').insert({ post_id: id, user_id: me.id }).then(function (r) { if (r.error) toast('点赞失败', 'warn'); else fetchPosts(); });
      }
    });
  }
  function sendComment(id) {
    requireAuth(function () {
      var el = byId('scCmt-' + id); if (!el || !el.value.trim()) return;
      sb.from('comments').insert({ post_id: id, user_id: me.id, content: el.value.trim() }).then(function (r) {
        if (r.error) { toast('评论失败', 'warn'); return; }
        el.value = ''; fetchPosts();
      });
    });
  }

  /* ---------- 好友 ---------- */
  function pairKey(a, b) { return a < b ? [a, b] : [b, a]; }

  function fetchFriends() {
    if (!sb || !me) return Promise.resolve([]);
    return Promise.all([
      sb.from('friendships').select('id,user_a,user_b,created_at').eq('user_a', me.id),
      sb.from('friendships').select('id,user_a,user_b,created_at').eq('user_b', me.id),
      sb.from('friend_requests').select('id,from_id,to_id,status,created_at').eq('from_id', me.id),
      sb.from('friend_requests').select('id,to_id,from_id,status,created_at').eq('to_id', me.id),
      sb.from('profiles').select('id,phone,nickname,avatar_color')
    ]).then(function (rs) {
      if (rs[0].error || rs[1].error || rs[2].error || rs[3].error || rs[4].error) { toast('加载好友失败', 'warn'); return []; }
      var allFriends = (rs[0].data || []).concat(rs[1].data || []);
      var allReqs = (rs[2].data || []).concat(rs[3].data || []);
      var profs = {}; (rs[4].data || []).forEach(function (p) { profs[p.id] = p; });
      friendsCache = allFriends.map(function (f) {
        var other = f.user_a === me.id ? f.user_b : f.user_a;
        return { id: f.id, peer: profs[other] || { id: other, nickname: '安星用户', phone: '' }, since: f.created_at };
      });
      reqsCache = allReqs.filter(function (r) { return r.status === 'pending'; });
      renderFriends();
      return friendsCache;
    });
  }

  function renderFriends() {
    var box = byId('scFriendList'); if (!box) return;
    var reqBox = byId('scReqList');
    if (!me) { box.innerHTML = '<div class="sc-empty">登录后可以添加好友 <button class="sc-link" data-sc-action="auth">去登录</button></div>'; return; }
    var incoming = (reqsCache || []).filter(function (r) { return r.to_id === me.id; });
    var outgoing = (reqsCache || []).filter(function (r) { return r.from_id === me.id; });
    if (reqBox) {
      var profs = {};
      /* 昵称从 friendships 查询里补不上，单独取 */
      sb.from('profiles').select('id,nickname,phone,avatar_color').then(function (r) {
        (r.data || []).forEach(function (p) { profs[p.id] = p; });
        var html = incoming.map(function (r) {
          var p = profs[r.from_id] || { nickname: '用户', phone: '' };
          return '<div class="sc-req">' + avatar(p.nickname, p.avatar_color) + '<div><b>' + esc(p.nickname) + '</b><small>' + esc(p.phone) + ' 想加你好友</small></div>' +
            '<button data-sc-action="accept" data-id="' + r.id + '" data-peer="' + r.from_id + '">同意</button>' +
            '<button data-sc-action="reject" data-id="' + r.id + '">忽略</button></div>';
        }).join('');
        html += outgoing.map(function (r) {
          var p = profs[r.to_id] || { nickname: '用户', phone: '' };
          return '<div class="sc-req"><span class="sc-avatar">…</span><div><b>已请求添加 ' + esc(p.nickname) + '</b><small>等待对方同意</small></div></div>';
        }).join('');
        reqBox.innerHTML = html || '<div class="sc-empty">暂无好友请求</div>';
      });
    }
    box.innerHTML = (friendsCache || []).map(function (f) {
      return '<button class="sc-friend" data-sc-action="openchat" data-peer="' + f.peer.id + '">' + avatar(f.peer.nickname, f.peer.avatar_color) +
        '<span><b>' + esc(f.peer.nickname) + '</b><small>' + esc(f.peer.phone) + '</small></span><em>聊天 ›</em></button>';
    }).join('') || '<div class="sc-empty">还没有好友 · 搜账号添加第一位吧</div>';
  }

  function searchFriend() {
    requireAuth(function () {
      var input = byId('scSearchPhone'); var phone = input.value.replace(/\D/g, '');
      if (!/^1\d{10}$/.test(phone)) { toast('请输入对方完整手机号', 'warn'); return; }
      sb.from('profiles').select('id,phone,nickname,avatar_color').eq('phone', phone).then(function (r) {
        if (r.error) { toast('搜索失败', 'warn'); return; }
        var p = (r.data || [])[0];
        if (!p) { toast('该手机号还没有注册安星社交账号', 'warn'); return; }
        if (p.id === me.id) { toast('不能加自己为好友', 'warn'); return; }
        var isFriend = (friendsCache || []).some(function (f) { return f.peer.id === p.id; });
        if (isFriend) { toast('你们已经是好友了', 'info'); openChat(p.id); return; }
        sb.from('friend_requests').insert({ from_id: me.id, to_id: p.id }).then(function (r2) {
          if (r2.error) { toast('请求失败：' + r2.error.message, 'warn'); return; }
          toast('已发送好友请求 · 等对方同意', 'success'); fetchFriends();
        });
      });
    });
  }

  function acceptReq(id, peer) {
    var a = pairKey(me.id, peer)[0], b = pairKey(me.id, peer)[1];
    sb.from('friend_requests').update({ status: 'accepted' }).eq('id', id).then(function (r) {
      if (r.error) { toast('操作失败', 'warn'); return; }
      return sb.from('friendships').upsert({ user_a: a, user_b: b }).then(function (r2) {
        if (r2.error) { toast('建立好友失败', 'warn'); return; }
        toast('已成为好友 · 可以聊天了', 'success'); fetchFriends();
      });
    });
  }

  /* ---------- 聊天 ---------- */
  function openChat(peerId) {
    chatWith = peerId;
    XA.go('chat', false);
    sb.from('profiles').select('id,phone,nickname,avatar_color').eq('id', peerId).then(function (r) {
      var p = (r.data || [])[0];
      var title = byId('scChatTitle'); if (title) title.textContent = p ? p.nickname : '好友';
      var sub = byId('scChatSub'); if (sub) sub.textContent = p ? p.phone : '';
    });
    fetchMessages();
  }
  function fetchMessages() {
    if (!sb || !me || !chatWith) return;
    var a = pairKey(me.id, chatWith)[0], b = pairKey(me.id, chatWith)[1];
    /* 双方消息都取：RLS 保证只有自己收发的可读 */
    Promise.all([
      sb.from('messages').select('id,sender_id,receiver_id,content,created_at')
        .eq('sender_id', me.id).eq('receiver_id', chatWith).order('created_at', { ascending: true }).limit(300),
      sb.from('messages').select('id,sender_id,receiver_id,content,created_at')
        .eq('sender_id', chatWith).eq('receiver_id', me.id).order('created_at', { ascending: true }).limit(300)
    ]).then(function (rs) {
      if (rs[0].error || rs[1].error) return;
      chatCache = (rs[0].data || []).concat(rs[1].data || []).sort(function (a, b) {
        return new Date(a.created_at) - new Date(b.created_at);
      });
      renderChat();
    });
  }
  function renderChat() {
    var box = byId('scChatList'); if (!box) return;
    box.innerHTML = chatCache.map(function (m) {
      var mine = m.sender_id === me.id;
      return '<div class="sc-msg ' + (mine ? 'mine' : '') + '"><div>' + esc(m.content) + '</div><small>' + hhmm(m.created_at) + '</small></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  function sendMessage() {
    var el = byId('scChatInput'); if (!el || !el.value.trim() || !chatWith) return;
    var text = el.value.trim(); el.value = '';
    sb.from('messages').insert({ sender_id: me.id, receiver_id: chatWith, content: text }).then(function (r) {
      if (r.error) { toast('发送失败：' + r.error.message, 'warn'); return; }
      fetchMessages();
    });
  }
  function startRealtime() {
    if (!sb || realtime || !me) return;
    realtime = sb.channel('anxing-social-' + me.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, function (payload) {
        var m = payload.new;
        if (m.receiver_id === me.id || m.sender_id === me.id) {
          if (chatWith && (m.sender_id === chatWith || m.receiver_id === chatWith)) fetchMessages();
          else toast('收到新消息', 'info');
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, function () {
        feedCache = null; if (XA.current === 'feed') fetchPosts();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, function () {
        if (XA.current === 'friends') fetchFriends();
      })
      .subscribe();
  }

  /* ---------- 账户状态（我的页 / 社区页共用，统一为一套账号） ---------- */
  function maskPhone(p) {
    return String(p || '').replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
  }
  /* 社交登录后同步写入「我的」页早期本机账号，避免两套状态不一致、也避免再次弹登录门 */
  function syncLegacyAccount() {
    if (!window.XA || !XA.account || !me) return;
    XA.account.loggedIn = true;
    XA.account.phone = me.phone;
    XA.account.nickname = me.nickname;
    try { localStorage.setItem('xa_account', JSON.stringify(XA.account)); } catch (e) {}
  }
  /* 「我的」页顶部资料卡以社交账号为准，未登录时兜底显示旧账号 */
  function renderMainProfile() {
    var card = document.querySelector('[data-screen="profile"] .profile-card');
    if (!card) return;
    var old = (window.XA && XA.account) || {};
    var name = card.querySelector('b'), sub = card.querySelector('small');
    var av = card.querySelector('.profile-avatar'), lv = card.querySelector('.level');
    var phone = me ? me.phone : (old.loggedIn ? old.phone : '');
    var nick = me ? me.nickname : (old.loggedIn ? old.nickname : '');
    if (name) name.textContent = nick || '未登录 · 点击登录';
    if (sub) sub.textContent = phone
      ? ('手机号：' + maskPhone(phone) + (me ? ' · 已连续守护 3 晚' : ' · 点击开通社交账号'))
      : '点击登录 / 注册社交账号';
    if (av) av.textContent = nick ? nick.charAt(0) : '安';
    if (lv) lv.textContent = (me || old.loggedIn) ? '夜行者 Lv.3' : '游客模式';
    card.style.cursor = 'pointer';
  }
  /* 接管旧账号的渲染 / 退出 / 切换，保证「我的」页与社交账号同进同出 */
  function hookMainAccount() {
    if (!window.XA) return;
    if (XA.renderAccount) {
      var origRender = XA.renderAccount;
      XA.renderAccount = function () { origRender.apply(this, arguments); renderMainProfile(); };
    }
    if (XA.go) {
      var origGo = XA.go;
      XA.go = function (to) {
        var r = origGo.apply(this, arguments);
        if (to === 'profile') setTimeout(renderMainProfile, 0);
        return r;
      };
    }
    ['logout-account', 'switch-account'].forEach(function (k) {
      if (!XA.actions || !XA.actions[k]) return;
      var orig = XA.actions[k];
      XA.actions[k] = function () {
        if (me && sb) {
          try { sb.auth.signOut(); } catch (e) {}
          me = null; feedCache = friendsCache = reqsCache = null;
          try { localStorage.removeItem('anxing_social_me'); } catch (e) {}
          renderAccount();
        }
        return orig.apply(this, arguments);
      };
    });
    renderMainProfile();
  }

  function renderAccount() {
    qa('[data-sc-auth-state]').forEach(function (el) {
      el.innerHTML = me
        ? '<b>' + esc(me.nickname) + '</b><small>' + esc(maskPhone(me.phone)) + ' · 已登录</small><button class="sc-link" data-sc-action="logout">退出</button>'
        : '<b>社交账号未登录</b><small>登录后发帖、加好友、聊天</small><button class="sc-link" data-sc-action="auth">登录 / 注册</button>';
    });
    renderMainProfile();
  }
  function refreshAll() { renderAccount(); fetchPosts(); fetchFriends(); startRealtime(); }

  /* ---------- 页面模板（必须在 XA.init 前注册） ---------- */
  window.XA_SCREENS = window.XA_SCREENS || {};
  XA_SCREENS.feed = `
<section class="screen scroll-screen" data-screen="feed">
  <header class="page-head">
    <button class="icon-btn" data-back="community">${ic('back')}</button>
    <div class="head-title"><h2>夜行记</h2><small>大家走过的高光路</small></div>
  </header>
  <div class="sc-wrap">
    <div class="sc-compose">
      <div class="sc-auth-state" data-sc-auth-state></div>
      <textarea id="scPostText" maxlength="2000" placeholder="写下你走夜路的经历…"></textarea>
      <input id="scPostRoad" maxlength="60" placeholder="路段（选填，如 藏龙东街 → 美院南门）">
      <div class="sc-compose-bar"><label class="sc-file"><input type="file" id="scPostImg" accept="image/*">＋ 配图</label><button id="scPublish">发布</button></div>
    </div>
    <div id="scFeedList"></div>
  </div>
</section>`;

  XA_SCREENS.friends = `
<section class="screen scroll-screen" data-screen="friends">
  <header class="page-head">
    <button class="icon-btn" data-back="community">${ic('back')}</button>
    <div class="head-title"><h2>我的好友</h2><small>真实账号 · 真人聊天</small></div>
  </header>
  <div class="sc-wrap">
    <div class="sc-auth-state" data-sc-auth-state></div>
    <div class="sc-search"><input id="scSearchPhone" maxlength="11" inputmode="numeric" placeholder="输入对方手机号搜索"><button id="scSearchGo">加好友</button></div>
    <div class="sc-block"><h3>好友请求</h3><div id="scReqList"></div></div>
    <div class="sc-block"><h3>我的好友</h3><div id="scFriendList"></div></div>
  </div>
</section>`;

  XA_SCREENS.chat = `
<section class="screen" data-screen="chat">
  <header class="page-head">
    <button class="icon-btn" data-back="friends">${ic('back')}</button>
    <div class="head-title"><h2 id="scChatTitle">好友</h2><small id="scChatSub"></small></div>
  </header>
  <div id="scChatList" class="sc-chat-list"></div>
  <div class="sc-chat-bar"><input id="scChatInput" maxlength="2000" placeholder="发消息…"><button id="scChatSend">发送</button></div>
</section>`;

  /* ---------- 事件绑定（全局委托，避免重渲染丢失） ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-sc-action]');
    if (!el) return;
    var a = el.dataset.scAction, id = el.dataset.id, peer = el.dataset.peer;
    if (a === 'auth') authSheet('login');
    else if (a === 'logout') signOut();
    else if (a === 'like') toggleLike(id);
    else if (a === 'cmt') { var box = byId('scCmts-' + id); if (box) box.classList.toggle('open'); }
    else if (a === 'sendcmt') sendComment(id);
    else if (a === 'delpost') {
      sb.from('posts').delete().eq('id', id).eq('author_id', me ? me.id : '').then(function (r) {
        if (r.error) toast('只能删除自己发布的动态', 'warn'); else { toast('已删除', 'success'); fetchPosts(); }
      });
    } else if (a === 'share') {
      var text = (feedCache || []).filter(function (p) { return p.id === id; })[0];
      var shareText = text ? (text.author.nickname + ' 的夜行记：' + text.content) : '安星 · 夜行记';
      if (navigator.share) navigator.share({ title: '安星 · 夜行记', text: shareText }).catch(function () {});
      else { toast('长按内容可复制分享', 'info'); }
    } else if (a === 'accept') acceptReq(id, peer);
    else if (a === 'reject') {
      sb.from('friend_requests').update({ status: 'rejected' }).eq('id', id).then(function () { fetchFriends(); });
    } else if (a === 'openchat') openChat(peer);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'scChatInput') sendMessage();
    if (e.target.id === 'scSearchPhone') searchFriend();
  });

  /* 全局按钮（页面静态部分，DOM 重建后仍需绑定 → 委托到 document） */
  document.addEventListener('click', function (e) {
    if (e.target.closest('#scPublish')) publishPost();
    if (e.target.closest('#scSearchGo')) searchFriend();
    if (e.target.closest('#scChatSend')) sendMessage();
    var nav = e.target.closest('[data-sc-goto]');
    if (nav) {
      var to = nav.dataset.scGoto;
      XA.go(to, false);
      if (to === 'feed') fetchPosts();
      if (to === 'friends') fetchFriends();
    }
    /* 「我的」页资料卡由 legacy.js 统一接管（打开登录门 / 账号与资料），此处不重复绑定 */
  });

  /* ---------- 启动：Supabase 就绪后加载状态 ---------- */
  function boot() {
    if (!initSb()) { setTimeout(boot, 300); return; }  /* CDN 未加载完，等 */
    hookMainAccount();
    loadMe().then(function () {
      renderAccount();
      if (me) { fetchPosts(); fetchFriends(); startRealtime(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.XA_SOCIAL = {
    get me() { return me; },
    refresh: refreshAll,
    goFeed: function () { XA.go('feed'); fetchPosts(); },
    goFriends: function () { XA.go('friends'); fetchFriends(); },
    /* 供社区页内嵌面板读取同一份真实数据（登录后） */
    fetchPosts: fetchPosts,
    fetchFriends: fetchFriends,
    openChat: openChat,
    authSheet: authSheet,
    sb: function () { return sb; },
    loadMe: loadMe,
    signIn: signIn,
    signUp: signUp,
    bindFromLogin: bindFromLogin
  };
})();
