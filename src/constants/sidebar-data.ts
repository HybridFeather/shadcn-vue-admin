import { computed } from 'vue'

import type { NavGroup, NavItem } from '@/components/app-sidebar/types'
import type { AppMenuRecord, MenuNode } from '@/router/routes/types'

import { toMenuNodes } from '@/router/routes/types'
import { useMenuStore } from '@/stores/menu'

/**
 * 侧边栏数据
 *
 * 不再自己维护一份菜单，而是把菜单 store 里的 `AppMenuRecord[]` 转成侧边栏能渲染的结构。
 * 标题、图标、层级、是否展开全部来自同一处，菜单变了这里自然跟着变。
 */
function toNavItem(node: MenuNode): NavItem {
  if (node.children?.length) {
    return {
      title: node.title,
      icon: node.icon,
      defaultOpen: node.defaultOpen,
      items: node.children.map(toNavItem),
    } as NavItem
  }

  return {
    title: node.title,
    url: node.url ?? '',
    icon: node.icon,
  } as NavItem
}

/** 菜单记录 → 侧边栏分组结构 */
export function toNavGroups(routes: AppMenuRecord[]): NavGroup[] {
  return [{ items: toMenuNodes(routes).map(toNavItem) }]
}

/** 侧边栏分组，随菜单 store 变化 */
export function useNavGroups() {
  const menuStore = useMenuStore()
  return computed(() => toNavGroups(menuStore.menuList))
}

/** 命令面板另外要能跳转的页面，不显示在侧边栏 */
export const otherPages: NavGroup[] = []
