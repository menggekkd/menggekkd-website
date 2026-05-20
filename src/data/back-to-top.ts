/**
 * 返回顶部按钮配置文件 (Back to Top Button Configuration)
 * ─────────────────────────────────────────────────────────────────────────────
 * 这个文件用于集中管理“返回顶部”按钮的行为和显示规则。
 * 你可以在这里自由定制它的触发条件、图标和显示的页面。
 */

export const backToTopConfig = {
  /**
   * 允许显示按钮的页面路径列表 (Enabled Paths)
   * 
   * 用法:
   * 1. 如果你想在所有页面显示，请保留 ['*']
   * 2. 如果你只想在特定页面显示，请输入具体的路径，例如:
   *    ['/', '/about.html', '/portfolio.html']
   *    （注意：本地开发时首页路径是 '/'，构建后通常也是 '/' 或 '/index.html'）
   */
  enabledPaths: [
    '/',
    '/about',
    '/portfolio',
    '/works/illustrations',
    '/works/3d',
    '/works/videos',
    '/contact'
  ],
  
  /**
   * 滚动阈值 (Scroll Threshold)
   * 页面向下滚动多少像素 (px) 后才出现这个按钮？
   * 默认: 400 (大约滚动一屏多一点)
   */
  scrollThreshold: 400,

  /**
   * 按钮图标 (Icon Class)
   * 默认使用 Font Awesome 的向上箭头。你可以在这里改成任何其他的 Font Awesome 图标。
   */
  iconClass: 'fa-solid fa-arrow-up',

  /**
   * 层级 (Z-Index)
   * 确保按钮浮在普通内容上方，但又不会遮挡更重要的全屏弹窗（如灯箱 Lightbox）。
   */
  zIndex: 90
}
