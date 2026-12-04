import type { Router } from 'vue-router'

import { storeToRefs } from 'pinia'

import { HOME_PATH } from '@/constants/app'
import pinia from '@/plugins/pinia/setup'
import { useAuthStore } from '@/stores/auth'

/**
 * 无需登录即可访问的路径。
 * 登录、注册、忘记密码、两步验证都属于登录前流程，必须放行，
 * 否则用户永远进不去，2FA 这一步也走不完。
 */
const PUBLIC_PATHS = ['/auth', '/auth/']
const PUBLIC_PATH_PREFIXES = ['/auth/']

/**
 * 登录/注册入口。已登录时访问这些页面直接回首页，
 * 避免已登录用户重复登录；忘记密码、两步验证不在此列，登录后仍可查看。
 */
const AUTH_ENTRY_PATHS = ['/auth/sign-in', '/auth/sign-up']

function isPublicPath(path: string) {
  return PUBLIC_PATHS.includes(path) || PUBLIC_PATH_PREFIXES.some(prefix => path.startsWith(prefix))
}

export function setupAuthGuard(router: Router) {
  router.beforeEach((to) => {
    const authStore = useAuthStore(pinia)
    const { isLogin } = storeToRefs(authStore)

    // 已登录还去登录/注册入口：直接回首页
    if (isLogin.value && AUTH_ENTRY_PATHS.includes(to.path)) {
      return { path: HOME_PATH }
    }

    // 404 / 错误页通过路由 meta.public 显式放行，避免未登录时被踢去登录页
    const isPublicPage = to.meta.public === true || isPublicPath(to.path)

    // 默认全站需要登录，只有显式公开的页面除外
    if (!isLogin.value && !isPublicPage) {
      return {
        name: '/auth/sign-in',
        query: { redirect: to.fullPath },
      }
    }
  })
}
