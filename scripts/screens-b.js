XA_SCREENS.entertainment = `
<section class="screen scroll-screen" data-screen="entertainment">
  <header class="page-head flat">
    <div class="head-title left"><h2 data-i18n="entertainment">伴行</h2><small data-i18n="entertainmentSub">夜路很长，让声音陪你走</small></div>
  </header>

  <div class="ent-tabs">
    <button class="ent-tab active" data-action="ent-tab" data-ent-tab="music" aria-pressed="true">${ic('music')}<span data-i18n="entMusic">音乐</span></button>
    <button class="ent-tab" data-action="ent-tab" data-ent-tab="book" aria-pressed="false">${ic('clock')}<span data-i18n="entBook">听书</span></button>
  </div>

  <div class="ent-pane active" data-ent-pane="music">
    <div class="quick-modes">
      <button class="mode-tile mode-roam" data-action="roam-mode">
        <span class="mode-ico">${ic('navigation')}</span>
        <b>漫游模式</b><small>随机播放</small>
      </button>
      <button class="mode-tile mode-like" data-action="my-likes">
        <span class="mode-ico">${ic('heart')}</span>
        <b>我的喜欢</b><small>收藏的声音</small>
      </button>
      <button class="mode-tile mode-list" data-action="open-playlist" data-playlist="night">
        <span class="mode-ico">${ic('music')}</span>
        <b>伴行歌单</b><small>4 首 · 夜路</small>
      </button>
    </div>

    <div class="player-card glass">
      <div class="player-top"><span class="playing-tag" id="playingTag">${ic('music')} <span id="playingTagText">未播放</span></span><span class="hires">本地音源</span></div>
      <button class="source-row" data-action="music-source"><span>${ic('music')} <b data-i18n="musicSource">音源</b></span><span id="musicSourceLabel">点击导入音频 · 已就绪 4/4 首</span></button>
      <div class="track-hero">
        <div class="vinyl-stage">
          <div class="vinyl cover-fruity" id="vinyl">
            <span class="vinyl-label"><b id="vinylShort">果宝DJ</b><small>伴行歌单</small></span>
          </div>
          <span class="tonearm" aria-hidden="true"></span>
        </div>
        <div class="track-info">
          <span class="track-channel" id="trackChannel">夜行电台 · 01</span>
          <h3 id="trackTitle">果宝特攻DJ(管弦版)</h3>
          <small id="trackArtist">汽水音乐 · 完整歌曲</small>
          <em id="trackSubtitle">导入音频后点播放即出声</em>
          <div class="lyric-marquee"><span id="trackLyric">《果宝特攻DJ(管弦版)》待导入音频 · 在「音源」导入后点播放即出声</span></div>
        </div>
      </div>
      <div class="progress"><span id="trackProgress" style="width:0%"></span></div>
      <div class="progress-time"><span id="trackCurrent">0:00</span><span id="trackDuration">--:--</span></div>
      <div class="player-controls">
        <button data-action="prev">${ic('prev')}</button>
        <button class="play-btn" data-action="play">${ic('play')}</button>
        <button data-action="next">${ic('next')}</button>
        <button class="vol-btn" data-action="volume">${ic('volume')}</button>
      </div>
      <div class="volume-row" id="volumeRow"><span>音量</span><input type="range" min="0" max="100" value="60" id="volumeSlider"></div>
    </div>

    <div class="playlists">
      <button class="playlist p1 active" data-playlist-card="night" data-action="open-playlist" data-playlist="night"><span>${ic('music')}</span><b data-i18n="playlistNight">伴行歌单</b><small>4 首 · 果宝特攻 / Jack / 英雄故事 / Slowmotion</small>${ic('chevron')}</button>
      <button class="playlist p2" data-playlist-card="rain" data-action="open-playlist" data-playlist="rain"><span>${ic('glasses')}</span><b data-i18n="playlistRain">雨夜白噪音</b><small>白噪音歌单 · 2 段环境声</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="ent-pane" data-ent-pane="book">
    <div class="fq-login-mini">
      <span>${ic('play')} <span id="fanqieAccountSub">登录番茄小说账号后可收听完整小说</span></span>
      <button id="fanqieAccountBtn" data-action="fanqie-login">登录</button>
    </div>
    <button class="continue-card" data-action="continue-book" id="continueBook">
      <span class="continue-ico">${ic('play')}</span>
      <span class="continue-copy"><b id="continueTitle" data-i18n="continueListening">继续收听</b><small id="continueSub" data-i18n="continueHint">选一本书，开始今晚的伴行</small></span>
      ${ic('chevron')}
    </button>
    <div class="book-toolbar">
      <div class="bk-tabs"><button class="active" data-action="book-tab" data-tab-type="featured" data-i18n="fanqieFeatured">番茄精选</button><button data-action="book-tab" data-tab-type="favorites" data-i18n="fanqieCustom">我的书架</button></div>
      <button class="bk-refresh" data-action="book-refresh">${ic('settings')}<span data-i18n="refreshBooks">换一批</span></button>
    </div>
    <div class="book-grid" id="fanqieBookGrid"></div>
    <button class="fanqie-add" data-action="fanqie-add">${ic('plus')}<span data-i18n="fanqieImport">从番茄导入我的书架</span>${ic('chevron')}</button>
  </div>
</section>`;

XA_SCREENS.community = `
<section class="screen scroll-screen" data-screen="community">
  <div class="cm-top-band">
    <header class="page-head flat">
      <div class="head-title left"><h2>社区</h2><small>夜路不必一个人走</small></div>
      <button class="cm-profile-card" data-action="community-profile" aria-label="点击编辑主页">
        <span class="cm-profile-meta"><b>安星用户</b><small>ID 10086</small><em>点击编辑主页</em></span>
        <span class="cm-profile-avatar">安</span>
        ${ic('chevron')}
      </button>
    </header>
  </div>

  <div class="cm-tabs" id="cmTabs">
    <button class="cm-tab active" data-action="cm-tab" data-cm-tab="night" aria-label="夜行记">
      <span class="cm-tab-ico">${ic('moon')}</span><b>夜行记</b>
    </button>
    <button class="cm-tab" data-action="cm-tab" data-cm-tab="shop" aria-label="安心商城">
      <span class="cm-tab-ico">${ic('layers')}</span><b>安心商城</b>
    </button>
    <button class="cm-tab" data-action="cm-tab" data-cm-tab="friends" aria-label="我的好友">
      <span class="cm-tab-ico">${ic('users')}</span><b>我的好友</b>
    </button>
    <button class="cm-tab" data-action="cm-tab" data-cm-tab="buddy" aria-label="安心搭">
      <span class="cm-tab-ico">${ic('route')}</span><b>安心搭</b>
    </button>
  </div>

  <div class="cm-panes">
    <section class="cm-pane active" data-cm-pane="night">
      <div class="cm-feed-head">
        <span>夜路见闻 · 功能建议 · 地图标记</span>
        <button class="cm-compose-btn" data-action="cm-compose">${ic('plus')} 我要发帖</button>
      </div>
      <div class="cm-feed-list" id="cmFeedList"></div>
    </section>

    <section class="cm-pane" data-cm-pane="shop">
      <div class="cm-benefit shop"><span>${ic('shield')}</span><div><b>正品保障 · 七天无理由退货</b><small>概念演示商城 · 不会产生真实订单或扣费</small></div></div>
      <div class="shop-quick-row"><button data-action="shop-cart">${ic('plus')}购物车 <em class="shop-cart-count">0</em></button><button data-action="shop-orders">${ic('clock')}我的订单 <em class="shop-order-count">0</em></button></div>
      <div class="cm-section-head"><h3>安心好物</h3><small>为夜行安全而生</small></div>
      <div class="cm-goods" id="cmPanelGoods"></div>
      <p class="cm-note">以上为概念演示商品，不会产生真实订单或扣费。</p>
    </section>

    <section class="cm-pane" data-cm-pane="friends">
      <div class="cm-subtabs">
        <button class="cm-subtab active" data-action="cm-subtab" data-cm-subtab="list">我的好友</button>
        <button class="cm-subtab" data-action="cm-subtab" data-cm-subtab="add">加好友</button>
        <button class="cm-subtab" data-action="cm-subtab" data-cm-subtab="req">好友请求</button>
      </div>
      <div class="cm-subpanel active" data-cm-subpanel="list">
        <div class="cm-friend-list" id="cmPanelFriendList"></div>
      </div>
      <div class="cm-subpanel" data-cm-subpanel="add">
        <div class="cm-add-search">
          <input id="cmAddPhone" type="tel" inputmode="numeric" maxlength="11" placeholder="输入对方帐号或手机号搜索">
          <button data-action="cm-add-search">搜索添加</button>
        </div>
        <div class="cm-add-result" id="cmAddResult"></div>
      </div>
      <div class="cm-subpanel" data-cm-subpanel="req">
        <div class="cm-req-list" id="cmPanelReqList"></div>
      </div>
    </section>

    <section class="cm-pane" data-cm-pane="buddy">
      <div class="cm-zone cm-zone-buddy" id="cmBuddy">
        <div class="cm-zone-head"><span class="cm-zone-title"><h3>安心搭</h3><small id="cmQuota">免费体验 3 次</small></span></div>
        <p class="cm-zone-desc">找夜路搭子，发布同行预约 · 提前预约，不是即时匹配</p>
        <div id="cmVerify"></div>
        <div class="cm-benefit"><span>${ic('shield')}</span><div><b>同路段 AI 匹配</b><small>匹配与你途经同一段路线的人，起点与终点不必完全一致</small></div></div>
        <button class="cm-primary" data-action="buddy-publish">${ic('plus')} 发布夜路同行预约</button>
        <div class="cm-sub-head"><h4>我的预约</h4><small>可查看 AI 匹配结果</small></div>
        <div id="cmReservations"></div>
        <p class="cm-note">导航、听歌、听书等基础伴行功能永久免费 · 找搭子含 <b>3 次免费体验</b>，用完后纳入 VIP 增值权益</p>
      </div>
    </section>
  </div>
</section>`;

XA_SCREENS.buddyProfile = `
<section class="screen scroll-screen" data-screen="buddyProfile">
  <header class="page-head">
    <button class="icon-btn" data-back="community">${ic('back')}</button>
    <div class="head-title"><h2>个人主页</h2><small>对外展示 · 信息已脱敏</small></div>
  </header>
  <div class="bp-card glass">
    <span class="bp-avatar">安</span>
    <span class="bp-main"><b>安星用户</b><small>夜行者 Lv.3 · 武汉藏龙岛片区</small></span>
  </div>
  <div class="bp-verified">${ic('shield')}<span><b>该用户已完成实名认证</b><small>已通过身份核验 · 用于找夜路同行搭子</small></span></div>
  <div class="section-title"><h3>对外展示信息</h3><small>仅脱敏信息 · 保护隐私</small></div>
  <div class="menu-group bp-fields">
    <div><span class="menu-ico mint">${ic('user')}</span><span>性别</span><small>女</small></div>
    <div><span class="menu-ico amber">${ic('clock')}</span><span>年龄区间</span><small>20-25 岁</small></div>
    <div><span class="menu-ico blue">${ic('pin')}</span><span>常走区域</span><small>武汉 · 藏龙岛片区</small></div>
    <div><span class="menu-ico mint">${ic('route')}</span><span>同行偏好</span><small>走有路灯的主路 · 21:00-23:00</small></div>
  </div>
  <div class="bp-privacy">${ic('lock')}<span><b>隐私保护说明</b><small>真实姓名、手机号、具体住址与实时位置不会对外展示；仅展示性别、年龄区间等脱敏信息，实名认证只显示核验结果。</small></span></div>
  <button class="primary-btn" data-action="go-community">返回社区找搭子</button>
</section>`;

XA_SCREENS.shop = `
<section class="screen scroll-screen" data-screen="shop">
  <header class="page-head">
    <button class="icon-btn" data-back="community">${ic('back')}</button>
    <div class="head-title"><h2>安星商城</h2><small>安心好物 · 品牌正品</small></div>
  </header>
  <div class="cm-panel" id="cmShop">
    <div class="cm-benefit shop"><span>${ic('shield')}</span><div><b>正品保障 · 七天无理由退货</b><small>概念演示商城 · 不会产生真实订单或扣费</small></div></div>
    <div class="shop-quick-row"><button data-action="shop-cart">${ic('plus')}购物车 <em class="shop-cart-count">0</em></button><button data-action="shop-orders">${ic('clock')}我的订单 <em class="shop-order-count">0</em></button></div>
    <div class="cm-section-head"><h3>安心好物</h3><small>为夜行安全而生</small></div>
    <div class="cm-goods" id="cmGoods"></div>
    <p class="cm-note">以上为概念演示商品，不会产生真实订单或扣费。</p>
  </div>
</section>`;

XA_SCREENS.ar = `
<section class="screen scroll-screen" data-screen="ar">
  <header class="page-head">
    <button class="icon-btn" data-back="entertainment">${ic('back')}</button>
    <div class="head-title"><h2>安星 AR</h2><small><span data-i18n="arSub">眼镜控制台</span> · XA-0281</small></div>
    <button class="icon-btn" data-action="ar-settings">${ic('settings')}</button>
  </header>
  <div class="ar-device glass">
    <div class="ar-device-top"><span class="g-logo sm">${ic('glasses')}</span><span><b>安星 AR 眼镜</b><small>夜行增强版 · 镜架 XA-0281</small></span><span class="connected">已连接</span></div>
    <div class="ar-preview">
      <img src="assets/ar-preview.jpg" alt="AR 眼镜实时镜片画面">
      <button class="ar-full" data-action="ar-full">1080P ⛶</button>
    </div>
    <div class="ar-device-status"><span>82% <small>电量</small></span><span class="wear-status">${ic('check')} 佩戴中 <small>点击</small></span><span>${ic('wifi')} 强 <small>信号</small></span></div>
    <p class="ar-hint">双击镜腿切换模式 · 长按 3 秒紧急求助 <span>v1.4.2</span></p>
  </div>

  <div class="section-title"><h3>使用模式</h3><small>眼镜端实时同步</small></div>
  <div class="mode-grid">
    <button class="mode-card active" data-mode="3D 导航"><span class="mode-ico mint">${ic('navigation')}</span><b>3D 导航</b><small>抬头指引</small><span class="on-tag">ON</span></button>
    <button class="mode-card" data-mode="歌词模式"><span class="mode-ico amber">${ic('music')}</span><b>歌词模式</b><small>与音乐同步</small><span class="on-tag">4 首</span></button>
    <button class="mode-card" data-mode="游戏"><span class="mode-ico blue">${ic('plus')}</span><b>游戏</b><small>夜行小游戏</small><span class="on-tag">2 款</span></button>
  </div>

  <div class="section-title"><h3>导航操作</h3><small>与首页同一套按钮规范</small></div>
  <div class="ar-nav-actions">
    <button class="primary-btn" data-action="start-ar-nav">${ic('navigation')}进入 AR 导航<small>预计 18 分钟</small></button>
    <button class="ghost-btn ar-end" data-action="end-nav" hidden>${ic('close')}退出导航</button>
    <button class="square-btn" data-action="find-glasses" aria-label="查找眼镜">${ic('pin')}</button>
  </div>

  <div class="section-title"><h3>安全感知</h3><small id="armedText">自动报警已就绪</small></div>
  <div class="sensing-card glass">
    <div class="sensing-head"><span class="mint">${ic('shield')}</span><span><b>安全感知已开启</b><small>所有传感器工作正常</small></span><span class="armed">ARMED</span></div>
    <div class="sensing-grid">
      <button class="sense on" data-sense="动作检测"><span>${ic('navigation')} 动作检测</span><small>跌倒 / 剧烈运动</small><i></i></button>
      <button class="sense on" data-sense="掉落检测"><span>${ic('glasses')} 掉落检测</span><small>镜架离脸</small><i></i></button>
      <button class="sense on" data-sense="呼救识别"><span>${ic('siren')} 呼救识别</span><small>声纹关键词</small><i></i></button>
    </div>
    <p class="sensing-foot">触发自动动作前，发送位置，并通知你的紧急联系人</p>
  </div>

  <div class="audio-card glass"><span class="audio-ico">${ic('volume')}</span><span><b>开放式音频</b><small>不堵塞 · 你能听见环境声</small></span><input type="range" min="0" max="100" value="65" id="arVolume"></div>
  <p class="ar-connected">${ic('check')} 配对成功 · 已连续保护 1 小时 12 分钟</p>
</section>`;

XA_SCREENS.profile = `
<section class="screen scroll-screen" data-screen="profile">
  <header class="page-head flat"><div class="head-title left"><h2 data-i18n="profile">我的</h2><small data-i18n="profileSub">守护设置与夜行记录</small></div><button class="icon-btn" data-action="settings-appearance" aria-label="个性化管理">${ic('palette')}</button></header>
  <div class="profile-card glass"><span class="profile-avatar">安</span><span><b>安星用户</b><small>已连续守护 3 晚 · 武汉藏龙岛</small></span><span class="level">夜行者 Lv.3</span></div>
  <div class="stats-row"><div><b>18</b><small>安全行程</small></div><div><b>92</b><small>平均安全分</small></div><div><b id="statContacts">0</b><small>紧急联系人</small></div></div>
  <button class="vip-card" data-action="vip-open" id="vipCard">
    <span class="vip-crown">${ic('shield')}</span>
    <span class="vip-copy"><b>安星 VIP · 增值权益</b><small id="vipStatus">点击查看专属权益</small></span>
    ${ic('chevron')}
  </button>
  <div class="profile-divider"><b>守护管理</b><small>联系人 · 路线 · 记录</small></div>
  <div class="menu-group">
    <button data-action="contacts-manage"><span class="menu-ico mint">${ic('users')}</span><span data-i18n="contacts">紧急联系人</span><small id="contactsCount">0 位</small>${ic('chevron')}</button>
    <button data-action="routes-manage"><span class="menu-ico amber">${ic('route')}</span><span data-i18n="routes">我的安全路线</span><small id="routesCount">2 条</small>${ic('chevron')}</button>
    <button data-menu="history"><span class="menu-ico blue">${ic('clock')}</span><span data-i18n="history">守护记录</span>${ic('chevron')}</button>
    <button data-action="recordings"><span class="menu-ico coral">${ic('mic')}</span><span>守护录音记录</span><small id="recordCount">0 条</small>${ic('chevron')}</button>
    <button data-sc-goto="friends"><span class="menu-ico mint">${ic('users')}</span><span>我的好友</span><small>真实账号 · 聊天</small>${ic('chevron')}</button>
  </div>
  <div class="section-title profile-section"><h3 data-i18n="settings">设置</h3><small data-i18n="settingsSub">守护偏好与账号</small></div>
  <div class="menu-group">
    <button data-action="settings"><span class="menu-ico mint">${ic('settings')}</span><span data-i18n="settings">设置</span><small data-i18n="settingsPageSub">个性、安全与设备</small>${ic('chevron')}</button>
    <button data-action="shop-cart"><span class="menu-ico amber">${ic('plus')}</span><span>我的购物车</span><small class="shop-cart-count">0</small>${ic('chevron')}</button>
    <button data-action="shop-orders"><span class="menu-ico blue">${ic('clock')}</span><span>我的订单</span><small class="shop-order-count">0</small>${ic('chevron')}</button>
    <button data-action="open-guide"><span class="menu-ico amber">${ic('shield')}</span><span>使用指南</span><small>重新查看功能引导</small>${ic('chevron')}</button>
  </div>
  <div class="menu-group">
    <button data-action="feedback"><span class="menu-ico amber">${ic('comment')}</span><span data-i18n="feedback">问题反馈</span><small data-i18n="feedbackSub">联系客服</small>${ic('chevron')}</button>
  </div>
  <div class="menu-group account-actions">
    <button data-action="switch-account"><span class="menu-ico blue">${ic('users')}</span><span data-i18n="switchAccount">切换账号</span>${ic('chevron')}</button>
    <button data-action="logout-confirm" class="logout-row"><span class="menu-ico coral">${ic('close')}</span><span data-i18n="logout">退出登录</span>${ic('chevron')}</button>
  </div>
  <p class="version">安星 · 夜行安全系统 V3.0 · 八大原则增强版</p>
</section>`;

XA_SCREENS.guard = `
<section class="screen scroll-screen settings-screen" data-screen="guard">
  <header class="page-head">
    <button class="icon-btn" data-back="settings">${ic('back')}</button>
    <div class="head-title"><h2>守护功能</h2><small>位置跟随、雷达扫描与语音提醒</small></div>
  </header>

  <div class="pz-hero glass">
    <span class="pz-hero-ico">${ic('shield')}</span>
    <span><b>夜行守护开关</b><small>按需开启或关闭，全部设置保存在本机</small></span>
  </div>

  <div class="pz-block">
    <div class="pz-block-head"><div><b>安全与定位</b><small>SOS 缓冲与四项实时守护能力</small></div></div>
    <div class="pz-body guard-settings" id="guardSettings"></div>
  </div>
  <p class="version">安星 · 夜行安全系统 V3.0 · 八大原则增强版</p>
</section>`;

XA_SCREENS.settings = `
<section class="screen scroll-screen settings-screen" data-screen="settings">
  <header class="page-head">
    <button class="icon-btn" data-back="profile">${ic('back')}</button>
    <div class="head-title"><h2 data-i18n="settings">设置</h2><small data-i18n="settingsPageSub">个性、安全与设备</small></div>
  </header>

  <div class="settings-hero glass">
    <span class="profile-avatar">安</span>
    <span><b>安星用户</b><small data-i18n="settingsSub">守护偏好与账号</small></span>
    <span class="level">Lv.3</span>
  </div>

  <div class="settings-block" id="settingsPersonalize">
    <div class="settings-block-head"><span><b>个性化管理</b><small>外观、深色模式、主题色与地图点位样式</small></span></div>
    <div class="pz-block">
      <div class="pz-block-head"><div><b>外观模式</b><small id="appearanceLabel">跟随系统 / 深色 / 浅色</small></div></div>
      <div class="pz-body" id="pzAppearance"></div>
    </div>
    <div class="pz-block">
      <div class="pz-block-head"><div><b>主题色</b><small>仅改变强调色，不影响深浅色模式</small></div></div>
      <div class="pz-body" id="pzTheme"></div>
    </div>
    <div class="pz-block">
      <div class="pz-block-head"><div><b>地图点位样式</b><small>路灯 / 监控 / 安全点 / 照明不足</small></div></div>
      <div class="pz-body" id="pzMarkers"></div>
    </div>
    <div class="menu-group">
      <button data-action="settings-language"><span class="menu-ico blue">${ic('glasses')}</span><span data-i18n="language">管理语言</span><small data-i18n="languageName">简体中文</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="settings-block">
    <div class="settings-block-head"><span><b>守护功能</b><small>位置跟随、雷达扫描、语音提醒与报警缓冲</small></span></div>
    <div class="menu-group">
      <button data-action="guard-settings"><span class="menu-ico mint">${ic('shield')}</span><span>守护功能设置</span><small>4 项开关 · 报警缓冲</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="settings-block">
    <div class="settings-block-head"><span><b data-i18n="securityPrivacySettings">安全隐私设置</b><small data-i18n="securityPrivacySub">权限、账号与访问范围</small></span></div>
    <div class="menu-group">
      <button data-action="privacy-settings"><span class="menu-ico mint">${ic('lock')}</span><span data-i18n="privacyManage">隐私与权限</span><small>4 项开关</small>${ic('chevron')}</button>
      <button data-action="route-pref"><span class="menu-ico blue">${ic('navigation')}</span><span>路线偏好</span><small id="routePrefLabel">夜行优先 · 安全第一</small>${ic('chevron')}</button>
      <button data-action="account-security"><span class="menu-ico amber">${ic('users')}</span><span data-i18n="accountSecurity">账号与安全</span><small data-i18n="deviceBound">已绑定设备</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="settings-block">
    <div class="settings-block-head"><span><b>真实地图服务</b><small>全中国真实地点搜索 · 米级精确坐标</small></span></div>
    <div class="menu-group">
      <button data-action="geo-key"><span class="menu-ico mint">${ic('pin')}</span><span>地图服务状态</span><small id="geoKeyState">已启用 · 米级精确坐标</small>${ic('chevron')}</button>
      <button data-action="geo-locate"><span class="menu-ico blue">${ic('navigation')}</span><span>我的实时位置</span><small id="geoLocState">GPS / 北斗实时定位</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="settings-block">
    <div class="settings-block-head"><span><b data-i18n="otherSettings">其他设置</b><small data-i18n="otherSub">关于、设备与帮助</small></span></div>
    <div class="menu-group">
      <button data-menu="about"><span class="menu-ico blue">${ic('shield')}</span><span data-i18n="about">关于安星</span>${ic('chevron')}</button>
      <button data-menu="device"><span class="menu-ico amber">${ic('glasses')}</span><span data-i18n="device">AR 眼镜设备</span><small>已连接</small>${ic('chevron')}</button>
      <button data-action="feedback"><span class="menu-ico mint">${ic('comment')}</span><span data-i18n="feedback">问题反馈</span><small data-i18n="contactService">联系在线客服</small>${ic('chevron')}</button>
    </div>
  </div>

  <div class="menu-group account-actions">
    <button data-action="switch-account"><span class="menu-ico blue">${ic('users')}</span><span data-i18n="switchAccount">切换账号</span>${ic('chevron')}</button>
    <button data-action="logout-confirm" class="logout-row"><span class="menu-ico coral">${ic('close')}</span><span data-i18n="logout">退出登录</span>${ic('chevron')}</button>
  </div>
  <p class="version">安星 · 夜行安全系统 V3.0 · 八大原则增强版</p>
</section>`;
