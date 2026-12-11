import 'vue-router'

export {}

declare module 'vue-router' {
  interface RouteMeta {
    /** 为 true 时该页面无需登录即可访问，守卫不校验登录也不校验登录表 */
    public?: boolean
    /** 页面使用的 layout，为 false 时不套用默认布局 */
    layout?: boolean | string
  }
}
