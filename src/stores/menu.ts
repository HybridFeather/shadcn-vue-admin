import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { AppMenuRecord } from '@/router/routes/types'

import { authRoutes } from '@/router/routes/auth-routes'

/**
 * 菜单状态
 *
 * 结构照搬 wolbachia 的 `useMenuStore`：持有菜单树与「是否已加载」标记。
 * Pinia 是内存状态，**刷新页面后 `loaded` 自然回到 false**，所以每次刷新都会重新走一遍
 * `load()`——这正是「刷新即重新生成菜单」的来源。
 *
 * 本项目的菜单来自本地常量；admin 项目接后端时，只需要把 `load()` 里那一行换成接口调用，
 * 守卫、侧边栏、命令面板都不用动。
 */
export const useMenuStore = defineStore('menu', () => {
  /** 当前菜单树 */
  const menuList = ref<AppMenuRecord[]>([])
  /** 是否已加载，避免每次导航都重复加载 */
  const loaded = ref(false)

  /** 设置菜单树 */
  function setMenuList(list: AppMenuRecord[]) {
    menuList.value = list
    loaded.value = true
  }

  /**
   * 加载菜单
   *
   * 现在是同步读本地常量，签名保持 async 是为了将来换成接口时调用方无需改动：
   * `menuList.value = await Api.menus()`
   */
  async function load() {
    if (loaded.value)
      return
    setMenuList(authRoutes)
  }

  /** 退出登录时清空，避免下个账号看到上一个账号的菜单 */
  function reset() {
    menuList.value = []
    loaded.value = false
  }

  return { menuList, loaded, load, reset }
})
