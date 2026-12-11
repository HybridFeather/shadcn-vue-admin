import type { Router } from 'vue-router'

import { storeToRefs } from 'pinia'

import { HOME_PATH } from '@/constants/app'
import pinia from '@/plugins/pinia/setup'
import { publicRoutes } from '@/router/routes/public-routes'
import { matchMenuPath } from '@/router/routes/types'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'

/**
 * 登录/注册入口。已登录时访问这些页面直接回首页，
 * 避免已登录用户重复登录；忘记密码、两步验证不在此列，登录后仍可查看。
 */
const AUTH_ENTRY_PATHS = ['/auth/sign-in', '/auth/sign-up']

/** 服务端在刷新令牌下发时同时写这个 JS 可读标记，只用来判断「要不要尝试续期」 */
const SESSION_HINT_COOKIE = 'brainrot_has_session'

/** 是否有可续期的会话标记 */
function hasSessionHint() {
  return document.cookie.split(';').some(part => part.trim() === `${SESSION_HINT_COOKIE}=1`)
}

/**
 * 全局前置守卫。
 *
 * 判定顺序：公开表 → 登录态（必要时续期）→ 业务菜单表。
 *
 * 访问令牌只在内存里，刷新页面就没了，所以冷启动阶段要先拿 HttpOnly 的刷新 cookie
 * 换一次令牌；换不到才踢回登录页。
 */
export function setupAuthGuard(router: Router) {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore(pinia)
    const { isLogin } = storeToRefs(authStore)

    // 1. 公开页：不校验登录，也不要求登记在业务菜单表里
    //    meta.public 留给动态路径的页面，例如 `[...path].vue` 这种兜底页
    if (to.meta.public === true || matchMenuPath(publicRoutes, to.path)) {
      // 已登录还去登录/注册入口，回首页
      if (isLogin.value && AUTH_ENTRY_PATHS.includes(to.path))
        return { path: HOME_PATH }
      return
    }

    // 2. 默认全站需要登录；内存里没令牌时先尝试用刷新 cookie 续上
    if (!isLogin.value && hasSessionHint()) {
      try {
        await authStore.refresh()
      }
      catch {
        // 续期失败按未登录处理，下面会跳登录页
        authStore.clear()
      }
    }

    if (!isLogin.value) {
      return {
        name: '/auth/sign-in',
        query: { redirect: to.fullPath },
      }
    }

    // 3. 确保菜单已就绪，再确认这条路径登记过菜单
    const menuStore = useMenuStore(pinia)
    await menuStore.load()
    if (!matchMenuPath(menuStore.menuList, to.path))
      return { path: '/errors/404' }
  })
}
