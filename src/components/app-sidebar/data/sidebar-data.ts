import type { ComputedRef } from 'vue'

import { computed } from 'vue'

import { useNavGroups } from '@/constants/sidebar-data'
import { useAuthStore } from '@/stores/auth'

import type { NavGroup, User } from '../types'

/**
 * 侧边栏数据
 *
 * 用户信息来自登录响应 / 会话状态；没登录时留空，避免露出占位数据。
 * 菜单来自菜单 store，是响应式的。
 */
export function useSidebarData(): { user: ComputedRef<User>, navMain: ComputedRef<NavGroup[]> } {
  const authStore = useAuthStore()

  const user = computed<User>(() => ({
    name: authStore.user?.display_name || authStore.user?.username || '',
    email: authStore.user?.email || '',
    avatar: '',
  }))

  return {
    user,
    navMain: useNavGroups(),
  }
}
