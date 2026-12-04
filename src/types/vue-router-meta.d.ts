import 'vue-router'

export {}

declare module 'vue-router' {
  interface RouteMeta {
    // 已废弃：全站默认需要登录，见 router/guard/auth-guard.ts
    auth?: boolean
    // 为 true 时该页面无需登录即可访问（404、错误页等）
    public?: boolean
  }
}
