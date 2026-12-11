import type { AppMenuRecord } from './types'

/**
 * 业务菜单表：需要登录才能访问的页面，同时是侧边栏的数据源。
 *
 * 每条记录带 id / title / icon / path / isHide / defaultOpen，形状对齐后端将来下发的
 * 菜单 VO。接入 RBAC 后，把这份常量换成后端返回的菜单即可：
 *
 * ```ts
 * const authRoutes = computed(() => menuStore.menuList)
 * ```
 *
 * 不在这张表里的路径一律按「不存在」处理，直接落 404——文件路由会给
 * `pages/**\/modules/*.vue` 这些私有组件也生成路由，靠这张表把它们挡在门外。
 */
export const authRoutes: AppMenuRecord[] = [
  {
    id: 1,
    path: '/general',
    meta: { title: '常规', icon: 'layout-grid', defaultOpen: true },
    children: [
      { id: 11, path: '/general/dashboard', meta: { title: '概览', icon: 'activity' } },
      { id: 12, path: '/general/keys', meta: { title: 'API 密钥', icon: 'key-round' } },
      { id: 13, path: '/general/usage', meta: { title: '使用记录', icon: 'file-text' } },
    ],
  },
  {
    id: 2,
    path: '/personal',
    meta: { title: '个人', icon: 'user-round', defaultOpen: true },
    children: [
      { id: 21, path: '/personal/wallet', meta: { title: '钱包', icon: 'wallet' } },
      { id: 22, path: '/personal/subscription', meta: { title: '我的订阅', icon: 'receipt-text' } },
    ],
  },
  // 只能从左下角用户菜单进入，不占侧边栏位置
  { id: 3, path: '/account', meta: { title: '账户设置', icon: 'settings', isHide: true } },
  // 根路径只做重定向，不需要菜单
  { id: 4, path: '/', meta: { title: '首页', isHide: true } },
]
