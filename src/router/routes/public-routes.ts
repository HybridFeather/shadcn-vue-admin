import type { AppMenuRecord } from './types'

/**
 * 公开菜单表：不需要登录即可访问。
 *
 * 只放两类：
 * - 登录、注册、忘记密码、两步验证属于登录前流程，拦下来就进不了站
 * - 错误页要让未登录用户也能看到，否则出错时只会被反复踢回登录页
 *
 * 用 `prefix: true` 表示整棵子树都放行。业务页面不写在这里，统一登记在 `auth-routes.ts`。
 */
export const publicRoutes: AppMenuRecord[] = [
  { path: '/auth', prefix: true, meta: { title: '登录' } },
  { path: '/errors', prefix: true, meta: { title: '错误页' } },
]
