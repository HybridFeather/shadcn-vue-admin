interface BaseNavItem {
  title: string
  /** iconify 图标名，如 `wallet`；由 MenuIcon 在运行时解析，后端换图标不用改前端 */
  icon?: string
  /** 目录类菜单是否在首次渲染时展开，缺省时仅在当前路由命中时展开 */
  defaultOpen?: boolean
}

export type NavItem
  = | BaseNavItem & {
    items: NavSubItem[]
    url?: never
    isActive?: boolean
  } | BaseNavItem & {
    url: string
    items?: never
  }

/**
 * A navigation entry as exposed by `useSidebarNavigation()`.
 * Covers top-level items and nested sub-items (whose `url` is optional).
 */
export type NavSubItem = BaseNavItem & {
  url?: string
  items?: NavSubItem[]
  isActive?: boolean
}

export interface NavGroup {
  /** 分组标题，留空则不渲染标题行；本项目不使用分组标题 */
  title?: string
  items: NavItem[]
}

export interface User {
  name: string
  avatar: string
  email: string
}

export interface SidebarData {
  user: User
  navMain: NavGroup[]
}
