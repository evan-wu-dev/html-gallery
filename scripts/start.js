function info() {
  dialog(
    'info',
    '驻车使用指南',
    '<p>车机浏览器打开 <b>html.gameapi.cloud</b>，点封面播放，右上角可以全屏。轻点画面可互动，也能唤回工具栏。</p><p>上下边缘横滑或双指横滑可切换场景。打开语音或手势面板可查看更多用法。声音默认关闭，收藏保存在当前浏览器。</p><p>点击分享图标可以复制网址、下载独立网页。语音、隔空挥手与连续切换需通过作品集使用。</p><div class="social"><button data-do="link">复制作品集网址</button><button data-do="author">关注作者</button></div>'
  );
}
const actions = {
  voice: voicePanel,
  listen,
  gesture: gesturePanel,
  camera: startCamera,
  stopCamera,
  fullscreen: toggleFull,
  like: () => favorite(),
  share,
  close: dismiss,
  info,
  play: () => enter(featured),
  back: () => leave(),
  left: () => paginate(-1),
  right: () => paginate(1),
  prev: () => step(-1),
  next: () => step(1),
  sound: () => setSound(!sound),
  retry: () => enter(current),
  copy: () => copy($('#scene-url').textContent, '已复制场景网址'),
  link: () => copy('https://html.gameapi.cloud/', '已复制作品集网址'),
  douyin: () => copy(social.douyin, '已复制抖音号，打开抖音搜索即可'),
  author: () =>
    dialog(
      'author',
      '关注作者',
      '<p>在抖音搜索 <b>' +
        escapeText(social.douyin) +
        '</b>，或打开<span class="phrase">\u5c0f\u7ea2\u4e66主页</span>，看看新场景和实车展示。</p>' +
        profiles()
    ),
};
document.addEventListener('click', (e) => {
  if (e.target === layer) return dismiss();
  if (current >= 0) reveal();
  const el = e.target.closest('button,a');
  if (!el) return;
  const d = el.dataset;
  if (d.do) {
    actions[d.do]();
    return;
  }
  if (d.nav) {
    likesOnly = d.nav === 'likes';
    category = '全部场景';
    filterCards();
    if (likesOnly || el.closest('#empty'))
      $('.collection').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (d.category) {
    category = d.category;
    filterCards();
  }
  if (d.feature) feature(+d.feature);
  if (d.fav) favorite(+d.fav);
  if (d.open && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    enter(+d.open);
  }
});
initUI();
route();
