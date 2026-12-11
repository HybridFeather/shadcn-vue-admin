import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useAuthStore } from '../auth'
import { useSidebarConfigStore } from '../sidebar-config'
import { useThemeStore } from '../theme'

describe('stores', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('updates auth state', () => {
    const authStore = useAuthStore()

    expect(authStore.isLogin).toBe(false)

    authStore.setSession({
      access_token: 'token',
      token_type: 'Bearer',
      access_expires_at: 0,
      session: { sid: 'sid', current: true, login_method: 'password', ip: '', user_agent: '', created_at: 0, last_active_at: 0, expires_at: 0 },
      user: { id: 1, username: 'demo', display_name: 'Demo', role_id: 1, status: 1, email: 'demo@example.com', quota: 0, used_quota: 0, request_count: 0, setting: '' },
      requires_2fa: false,
      flow_token: '',
      flow_expires_at: 0,
    })

    expect(authStore.isLogin).toBe(true)

    authStore.clear()

    expect(authStore.isLogin).toBe(false)
  })

  it('updates theme preferences', () => {
    const themeStore = useThemeStore()

    themeStore.setTheme('blue')
    themeStore.setRadius(0.75)
    themeStore.setContentLayout('full')

    expect(themeStore.theme).toBe('blue')
    expect(themeStore.radius).toBe(0.75)
    expect(themeStore.contentLayout).toBe('full')
  })

  it.each(['sidebar', 'inset', 'floating'] as const)('updates aside variant to %s independently of navigation mode', (variant) => {
    const sidebarConfigStore = useSidebarConfigStore()

    expect(sidebarConfigStore.asideVariant).toBe('sidebar')
    sidebarConfigStore.setNavigationMode('vercel')
    sidebarConfigStore.setAsideVariant(variant)

    expect(sidebarConfigStore.asideVariant).toBe(variant)
    expect(sidebarConfigStore.navigationMode).toBe('vercel')
  })

  it('updates sidebar navigation mode', () => {
    const sidebarConfigStore = useSidebarConfigStore()

    expect(sidebarConfigStore.navigationMode).toBe('collapsible')

    sidebarConfigStore.setNavigationMode('vercel')

    expect(sidebarConfigStore.navigationMode).toBe('vercel')
  })
})
