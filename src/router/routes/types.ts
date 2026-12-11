/**
 * 菜单项的展示信息
 *
 * 字段命名对齐后端将来下发的菜单 VO，接入 RBAC 时可以直接反序列化，
 * 不需要在前端再包一层。
 */
export interface AppMenuMeta {
  /** 菜单标题。后端下发的就是成品文案，不做 i18n 转换 */
  title: string
  /** iconify 图标名，例如 'wallet'；由 MenuIcon 在运行时解析，后端改图标不需要前端配合 */
  icon?: string
  /** 为 true 时不在侧边栏显示，但仍然是可访问的路由 */
  isHide?: boolean
  /** 目录类菜单是否首次渲染即展开 */
  defaultOpen?: boolean
}

/**
 * 一条菜单 / 路由记录
 *
 * 同时承担三件事：侧边栏渲染的数据源、路由白名单、将来后端菜单的反序列化目标。
 * 与手写静态路由表不同的是这里不带 component——组件由文件路由按 `pages/` 自动绑定。
 */
export interface AppMenuRecord {
  /** 菜单标识，后端下发时是路由 id */
  id?: string | number
  /** 路由路径，统一以 `/` 开头、末尾不带斜杠 */
  path: string
  /** 为 true 时按前缀匹配，覆盖该路径下的所有子路径 */
  prefix?: boolean
  meta: AppMenuMeta
  children?: AppMenuRecord[]
}

/** 去掉末尾斜杠，让 /general/keys 与 /general/keys/ 视为同一条路径 */
function normalize(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

/** 路径是否命中某条记录，按 prefix 标记决定精确还是前缀匹配 */
export function matchMenuPath(routes: AppMenuRecord[], path: string): boolean {
  const target = normalize(path)
  return routes.some((route) => {
    const base = normalize(route.path)
    const hit = route.prefix
      ? target === base || target.startsWith(`${base}/`)
      : target === base
    return hit || (route.children ? matchMenuPath(route.children, target) : false)
  })
}

/** 侧边栏菜单项：路径已经拼好，图标仍是名字，由 MenuIcon 运行时解析 */
export interface MenuNode {
  id?: string | number
  title: string
  /** 有 url 说明是叶子节点，没有则是可折叠目录 */
  url?: string
  /** iconify 图标名 */
  icon?: string
  defaultOpen?: boolean
  children?: MenuNode[]
}

/**
 * 把菜单记录转成侧边栏能直接渲染的节点树：过滤隐藏项、补全叶子节点的 url
 *
 * @param routes 菜单记录
 */
export function toMenuNodes(routes: AppMenuRecord[]): MenuNode[] {
  return routes
    .filter(route => !route.meta.isHide)
    .map((route) => {
      const node: MenuNode = {
        id: route.id,
        title: route.meta.title,
        icon: route.meta.icon,
        defaultOpen: route.meta.defaultOpen,
      }

      if (route.children?.length) {
        const children = toMenuNodes(route.children)
        if (children.length > 0)
          node.children = children
      }
      else {
        node.url = route.path
      }

      return node
    })
    .filter(node => node.url !== undefined || node.children !== undefined)
}
