# AGENTS.md — Brainrot-Console 前端

本文件是本目录的**开发规范**。接手任何任务前，先读完本文件，再读仓库根目录的 `../../AGENTS.md`。

> **优先级**：工作区级 `../../AGENTS.md` 高于本文件，其中的**会话模式**条款（默认只讨论方案、编码授权按轮次生效）在本目录同样有效。
> 本文件只写前端本仓的规范与接口契约。后端规范见 `../../BrainrotApi.Backend/AGENTS.md`。

---

## 1. 项目定位

`Brainrot-Console` 是 **`BrainrotApi.Console`（C# 管理后台后端）的配套前端**。

- 目标：把 `../../new-api/web` 里的管理页面**逐页搬迁**到本仓。
- `new-api/` 是**只读参考**：只翻页面结构、字段、交互，不改它任何文件。
- 后续还有一个独立的「管理员后台」（前端 + 后端）做业务隔离，**不在本仓**，不要提前为它预留抽象。
- 本仓脚手架是 `shadcn-vue-admin`，它自带的演示页（billing / apps / marketing / settings）与本项目无关，逐步替换。

---

## 2. 技术栈（已定稿，不要自行替换）

| 关注点 | 选型                                                                         |
| ------ | ---------------------------------------------------------------------------- |
| 框架   | Vue 3.5 + TypeScript 6 + Vite 8                                              |
| UI     | shadcn-vue（`new-york` / `neutral` / `lucide`），组件源码在 `components/ui/` |
| 样式   | Tailwind CSS v4                                                              |
| 请求   | ofetch + `@tanstack/vue-query`                                               |
| 表格   | `@tanstack/vue-table` + shadcn `table`                                       |
| 表单   | `@tanstack/vue-form` + zod                                                   |
| 状态   | Pinia 4                                                                      |
| 路由   | Vue Router 5，**文件路由**                                                   |
| 提示   | vue-sonner（`toast.*`）                                                      |
| 国际化 | vue-i18n，词条在 `plugins/i18n/{zh,en}.json`                                 |

**不引入新依赖**。确实要装，先问。

---

## 3. 后端契约（最容易写错的部分）

### 3.1 地址与环境变量

| 项       | 值                                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------------- |
| 后端宿主 | `BrainrotApi.Console`，本地 `http://localhost:5297`                                                         |
| 接口前缀 | `/api/v1`                                                                                                   |
| 环境变量 | `VITE_SERVER_API_URL=http://localhost:5297`、`VITE_SERVER_API_PREFIX=/api`、`VITE_SERVER_API_TIMEOUT=15000` |

`API_BASE_URL = URL + PREFIX`，因此 service 里的路径写 **`/v1/auth/login`**（`/v1` 属于路径，不属于 prefix）。

环境变量由 `validators/env.validator.ts` 的 zod schema 校验。**新增环境变量必须同时改 `.env.example` 和 schema**。

### 3.2 响应外壳

**统一为 `{ code, message, data }`，`code === 0` 表示成功，失败目前统一为 `1`**（错误码细分以后再定）。

```ts
export interface IResponse<T> {
  code: number // 0 成功
  message: string
  data: T | null
}
```

脚手架自带的 `services/types/response.type.ts` 是 `{data, extra, code, message, success}`，**与本项目不符，按上面的收口**。

判定写在 `lib/api-client.ts`，页面层不重复判断：

- 2xx 且 `code === 0` → 剥壳，返回 `data`。
- 2xx 但 `code !== 0` → `toast.error(message)` 后 reject。
- 401 → 清会话跳 `/auth/sign-in`。
- `403` / 4xx / 5xx → 按状态码提示；**数据库故障是 5xx，不能当未登录**。

### 3.3 字段命名：snake_case

后端 `JsonSetup` 用 `SnakeCaseLower`，DTO 显式标注 `[JsonPropertyName]`。前端 interface **直接照抄后端 JSON 字段名**：`access_token`、`display_name`、`created_at`、`used_quota`。

**不做驼峰转换**，不写 `userId` / `roleId`。

### 3.4 认证

| 项       | 约定                                                              |
| -------- | ----------------------------------------------------------------- |
| 访问令牌 | 登录响应的 `access_token`（JWT），存 Pinia                        |
| 请求头   | `Authorization: Bearer <access_token>`                            |
| 刷新令牌 | **HttpOnly cookie** `brainrot_refresh`，前端读不到、也不该读      |
| 会话提示 | JS 可读 cookie `brainrot_has_session`（值 `1`），只用于冷启动判断 |
| 携带凭据 | ofetch **必须 `credentials: 'include'`**，否则没法续期            |

冷启动放 `router/guard/auth-guard.ts`，不要散到页面：

1. store 里有令牌 → 放行。
2. 没有但有 `brainrot_has_session` → `POST /v1/auth/refresh`，成功则写 store 放行。
3. 都不行 → 跳 `/auth/sign-in`，带 `redirect`。

`requires_2fa === true` 时不下发会话、只给 `flow_token`：跳两步验证页，拿 `flow_token` + 6 位码调 `POST /v1/auth/2fa`。

### 3.5 没有 RBAC

既定前提，不要引入权限判断：

- 登录后所有人看到的页面、数据完全一致。
- 不写权限指令、不写 `hasRole()` 分支。
- 侧边栏**不按角色过滤**。

---

## 4. 目录落位

```
src/
├── pages/{目录}/{页面}/
│   ├── index.vue                 # 列表页 / 主页面
│   └── modules/{对象}_dialog.vue # 页面专属弹窗
├── services/api/{模块}/
│   ├── index.ts                  # 请求函数
│   └── types.ts                  # 请求/响应类型
├── components/ui/                # shadcn 生成物，不改
├── constants/                    # app-config、sidebar-data
├── stores/  composables/  validators/  layouts/  lib/
```

规则：

- 业务页面固定 `pages/{目录}/{页面}/index.vue`。例：渠道列表 = `pages/channel/list/index.vue`。
- 弹窗固定放同目录 `modules/`，命名 `{对象}_dialog.vue`（下划线）。
- 接口模块固定 `{index,types}.ts` 两文件，**不要**平铺成一个 `xxx.api.ts`。
- 页面私有组件放 `pages/{...}/modules/`，不为了「以后可能复用」提到全局 `components/`。
- `components/ui/` 是 shadcn 生成物：**不手改**，需要不同表现就在业务侧包一层或用 `cn()` 传 class。

---

## 5. API 层写法

```ts
import { apiFetch } from '@/lib/api-client'

// src/services/api/channel/index.ts
import * as Types from './types'

/** 渠道管理 API */

/** 查询渠道列表 */
export function list(data: Types.SearchChannelRequest) {
  return apiFetch<Types.SearchChannelResponse>('/v1/channel/list', { method: 'post', body: data })
}

/** 新增渠道 */
export function add(data: Types.AddChannelRequest) {
  return apiFetch('/v1/channel/add', { method: 'post', body: data })
}

/** 渠道详情 */
export function info(data: Types.ChannelInfoRequest) {
  return apiFetch<Types.ChannelInfoResponse>('/v1/channel/info', { method: 'post', body: data })
}

/** 修改渠道 */
export function modify(data: Types.ModifyChannelRequest) {
  return apiFetch('/v1/channel/modify', { method: 'post', body: data })
}

/** 删除渠道 */
export function del(data: Types.DeleteChannelRequest) {
  return apiFetch('/v1/channel/delete', { method: 'post', body: data })
}
```

约定：

- **函数名固定这几个动词**：`list` / `info` / `add` / `modify` / `del`（删除用 `del`，不用 `delete`/`remove`）、`init`（下拉选项预取）。
- 每个函数上方一行中文 JSDoc。
- 类型单独放 `types.ts`，命名 `{动词}{对象}Request` / `{动词}{对象}Response`；分页请求继承 `BaseSearchRequest`，分页响应继承 `BaseSearchResponse`。
- 页面里 `import * as Api`、`import * as Types`，用 `Api.list(...)`。
- **全站用 POST**（含查询）。
- 不要绕过 `apiFetch` 直接调 `ofetch` / `fetch`。

### 与 vue-query 的关系

`services/api` 只放**纯传输函数**（可脱离 Vue 单测）。查询/变更的 hook 写在页面侧或紧邻的 `*.query.ts`，**不要**把 hook 混进 `index.ts`：

```ts
// src/pages/channel/list/use-channel-query.ts
export function useChannelListQuery(query: Ref<Types.SearchChannelRequest>) {
  return useQuery({
    queryKey: ['channel-list', query],
    queryFn: () => Api.list(unref(query)),
  })
}
```

变更成功后用 `queryClient.invalidateQueries`，不在页面里手动刷新。

> ⚠️ **待定**：分页契约（`{page, pageSize}` + `{list, count}`）尚未最终拍板，新接口先按这套写。

---

## 6. 页面写法

### 列表页结构

```vue
<template>
  <div class="flex flex-col gap-4">
    <!-- 搜索区：shadcn Card + Input/Select + Button(重置/查询) -->
    <Card>…</Card>

    <!-- 表格区：标题 + 新增按钮 + DataTable + 分页 -->
    <Card>
      <CardHeader class="flex-row items-center justify-between">
        <CardTitle>渠道列表</CardTitle>
        <Button @click="handleAdd">
          新增渠道
        </Button>
      </CardHeader>
      <CardContent>…</CardContent>
    </Card>

    <ChannelDialog
      v-model="dialogVisible"
      :is-modify="isModify"
      :business-key="selectedId"
      @success="onSearch"
    />
  </div>
</template>
```

硬性要求：

- 表格**不要**再造 `BasicTable` 之类的封装，直接用 `@tanstack/vue-table` + shadcn `table`（脚手架 `billing-history` 是范例）。
- 列定义拆到同目录 `columns.ts`；行操作按钮拆成独立组件，不在 `columns.ts` 里堆 `h()` 逻辑。
- 分页、排序走 vue-table 的 row model，不手写。
- 加载中、空数据都要有明确状态，不许白屏。
- 状态列用 `Badge` + 语义色，不用纯文字。
- 危险操作（删除/禁用/重置）必须 `AlertDialog` 二次确认，文案写明对象名。

### 弹窗契约（固定四件套）

```ts
const props = defineProps<{
  modelValue: boolean // 显隐，v-model
  isModify: boolean // 新增 / 修改
  businessKey?: string // 修改时的主键
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void // 提交成功后让父页面刷新
}>()
```

- 内部用 `computed` 双向绑定 `visible`，`watch(() => props.modelValue)` 打开时加载选项与详情。
- 提交按钮带 loading 态，成功后 `emit('success')` 再关窗。
- 校验用 zod schema，放页面同目录 `validators/`，不在提交函数里手写 if。

### 样式

一律 Tailwind 原子类；条件类合并用 `cn()`（`@/lib/utils`）。不写全局 CSS 覆盖组件库。

---

## 7. 路由与导航

**路由是文件系统生成的**，没有静态路由表：

- `pages/channel/list/index.vue` → `/channel/list`。
- **默认全站都要登录**：`router/guard/auth-guard.ts` 里不再逐页判断，未登录访问任何页面都会被踢到 `/auth/sign-in` 并带 `redirect`。
- 公开的只有两类：`/auth/**`（登录、注册、忘记密码、2FA 都属于登录前流程）和标了 `meta.public: true` 的页面（404、错误页）。
- 已登录时访问 `/auth/sign-in`、`/auth/sign-in-2`、`/auth/sign-up` 会直接回首页；忘记密码、2FA 不在此列，登录后仍可打开。
- 新增业务页面**不需要**额外标记；如果确实要再加一个公开页，在它的 `<route lang="yaml">` 里写 `public: true`，不要改守卫里的白名单。

**侧边栏不是从路由推出来的**，要手工加一条：

```ts
// src/constants/sidebar-data.ts
const channelNavItem = { title: 'nav.channel', url: '/channel/list', icon: RouteIcon }
```

- 标题用 i18n key（`nav.*`），词条同时加到 `zh.json` 与 `en.json`。
- **页面内的其余文案一律硬编码中文**（标签、按钮、提示、表头、确认框），不额外造 i18n key。

---

## 8. 代码风格与提交

格式由 `@antfu/eslint-config` 强制执行，**不要手改格式**：

- 2 空格、单引号、无分号、import 自动排序。
- 改动后跑 `pnpm lint:fix`。
- 非琐碎改动必须 `pnpm build`（`vue-tsc -b && vite build`）通过；`pre-push` 钩子会自动跑。
- `components/ui/**` 已被 eslint 忽略，不用管。

### 测试

本仓有 vitest（脚手架自带）。本项目口径：

- **不新增业务测试**，以浏览器人工点检为准。
- 但**不许弄坏既有测试**；改到 `lib/api-client.ts`、`stores/auth.ts`、`plugins/i18n`、`utils/env.ts` 这些有测试的文件时，同步更新并跑 `pnpm test:run`。

这条是对脚手架原版「核心逻辑必须加测试」的有意收紧，要放开先问。

---

## 9. 待办

| 项                                     | 状态                                            |
| -------------------------------------- | ----------------------------------------------- |
| `.env.development`                     | ✅ 已建，指向 `http://localhost:5297`           |
| `IResponse` 改造                       | ❌ 仍是 `{data, extra, code, message, success}` |
| `apiFetch` 的 `credentials: 'include'` | ❌ 未设                                         |
| 登录页接 `/v1/auth`                    | ❌ 仍是演示皮肤                                 |
| 演示页与演示侧边栏清理                 | ❌ 未删                                         |

清理演示页、重建侧边栏**都是成批删改**，动手前先确认范围。

---

## 10. 迁移来源对照

`../../new-api/web/src/features/` → 本仓 `pages/`：

| new-api                                | 目标页面                |
| -------------------------------------- | ----------------------- |
| `dashboard`                            | `pages/dashboard`       |
| `channels`                             | `pages/channel/list`    |
| `keys`                                 | `pages/token/list`      |
| `users`                                | `pages/user/list`       |
| `usage-logs`                           | `pages/log/usage`       |
| `system-settings`                      | `pages/setting/system`  |
| `models` / `model-pricing`             | `pages/model/list`      |
| `redemption-codes`                     | `pages/redemption/list` |
| `subscriptions` / `wallet` / `pricing` | 待定                    |
| `system-info` / `performance-metrics`  | 待定                    |
| `auth` / `setup`                       | `pages/auth/sign-in`    |
| `rankings` / `playground` / `chat`     | 不在范围                |

搬的时候**以它的字段与交互为准**，外观用 shadcn-vue 原生组件。

---

## 11. 红线

1. **不碰 `../../new-api/`**，只读参考。
2. **不碰 `../../BrainrotApi.Backend/`**，后端改动另行授权。
3. **不写业务测试**（§8）。
4. **不新增抽象**：不造通用 CRUD 组件、不写 `BasicXxx` 式二次封装、不为「以后扩展」加配置项。
5. **不手改 `components/ui/`**。
6. **未在浏览器里跑通过的，不许说「完成」**：列表、搜索、分页、增改删、错误提示都要真点过。
