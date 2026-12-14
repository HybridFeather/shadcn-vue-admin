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

### 参考实现：密钥页

**`pages/general/keys/` 是本项目第一个做完的完整增删改查页面，新页面一律先读它再动手。**

它同时定死了页面布局与接口契约：

| 关注点                                      | 看哪个文件                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| 满高布局、搜索栏折叠、表格、分页            | `pages/general/keys/index.vue`                                                     |
| 新建 / 编辑复用一个弹窗、模式区分、详情回填 | `pages/general/keys/modules/key_dialog.vue`                                        |
| 一次性明文回显                              | `pages/general/keys/modules/key-created-dialog.vue`                                |
| 多选下拉、带校验的子对话框                  | `modules/model-multi-select.vue`、`modules/ip-whitelist-select.vue`                |
| 接口契约与假数据                            | `services/api/keys/{index,types}.ts`                                               |
| 后端对应的控制器与视图                      | `BrainrotApi.Backend/.../Controller/v1/KeyController.cs`、`Object/View/Key/Key.cs` |

它覆盖了：列表查询与筛选、分页、新建、编辑、启停、删除、二次确认、加载态、空态、字段格式化。**新页面缺什么，先看密钥页有没有现成写法，不要另起一套。**

---

## 2. 技术栈（已定稿，不要自行替换）

| 关注点 | 选型                                                                           |
| ------ | ------------------------------------------------------------------------------ |
| 框架   | Vue 3.5 + TypeScript 6 + Vite 8                                                |
| UI     | shadcn-vue（`new-york` / `neutral` / `lucide`），组件源码在 `components/ui/`   |
| 样式   | Tailwind CSS v4                                                                |
| 请求   | ofetch + `@tanstack/vue-query`                                                 |
| 表格   | `custom_components` 的 `CustomTable`（写法对齐 el-table），底层 shadcn `table` |
| 表单   | `@tanstack/vue-form` + zod                                                     |
| 状态   | Pinia 4                                                                        |
| 路由   | Vue Router 5，**文件路由**                                                     |
| 提示   | vue-sonner（`toast.*`）                                                        |
| 图标   | `@iconify/vue` + lucide 图标集，启动时离线注册（见 §6）                        |
| 国际化 | vue-i18n，词条在 `plugins/i18n/{zh,en}.json`                                   |

**不引入新依赖**。确实要装，先问。

---

## 3. 后端契约（最容易写错的部分）

### 3.1 地址与环境变量

| 项       | 值                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------- |
| 后端宿主 | `BrainrotApi.Console`，本地 `http://localhost:5297`                                                              |
| 接口前缀 | `/api/v1`                                                                                                        |
| 环境变量 | `VITE_SERVER_API_URL=`（**留空**）、`VITE_SERVER_API_PREFIX=/api`、`VITE_DEV_PROXY_TARGET=http://localhost:5297` |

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

| 项       | 约定                                                             |
| -------- | ---------------------------------------------------------------- |
| 访问令牌 | 登录响应的 `access_token`（JWT），存 Pinia                       |
| 请求头   | `Authorization: Bearer <access_token>`                           |
| 刷新令牌 | **HttpOnly cookie** `console_refresh`，前端读不到、也不该读      |
| 会话提示 | JS 可读 cookie `console_has_session`（值 `1`），只用于冷启动判断 |
| 携带凭据 | ofetch **必须 `credentials: 'include'`**，否则没法续期           |

cookie 名带 `console_` 前缀、且**从不设置 `Domain`**，所以只属于当前主机。`admin.cofgprod.ai` 是另一个子域，同一套代码换个前缀（`admin_refresh`）就能做到各自独立登录、互不吊销。部署上必须保持同源反代（`console.cofgprod.ai/api/*` → 后端），一旦让前端直连共享的 API 子域，cookie 会落到那个域名上被两个端共享。JWT 的 `audience` 是第二道锁：console 用 `cofgprod-console`、admin 用 `cofgprod-admin`，令牌也不能跨端复用。

冷启动放 `router/guard/auth-guard.ts`，不要散到页面：

1. store 里有令牌 → 放行。
2. 没有但有 `console_has_session` → `POST /v1/auth/refresh`，成功则写 store 放行。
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
│   ├── index.vue                        # 列表页 / 主页面
│   └── modules/{对象}_dialog.vue        # 页面专属弹窗（下划线命名）
├── services/api/{模块}/
│   ├── index.ts                         # 请求函数
│   └── types.ts                         # 请求/响应类型
├── components/ui/                       # shadcn 生成物，不改
├── custom_components/                   # 自建组件（CustomTable 等），见 §6
├── constants/                           # app-config、sidebar-data
├── stores/  composables/  validators/  layouts/  lib/
```

以密钥页为例：

```
pages/general/keys/
├── index.vue                    # 搜索 + 表格 + 分页 + 二次确认
├── validators/ip.validator.ts   # 页面专属校验
└── modules/
    ├── key_dialog.vue           # 新建 / 编辑共用弹窗
    ├── key-created-dialog.vue   # 一次性明文回显
    ├── model-multi-select.vue   # 多选下拉
    └── ip-whitelist-select.vue  # 带子对话框的列表选择器
```

规则：

- 业务页面固定 `pages/{目录}/{页面}/index.vue`。例：密钥列表 = `pages/general/keys/index.vue`。
- 弹窗固定放同目录 `modules/`，命名 `{对象}_dialog.vue`（下划线）。其余页面私有组件用短横线（`model-multi-select.vue`）。
- 页面专属的 zod 校验放同目录 `validators/`。
- 接口模块固定 `{index,types}.ts` 两文件，**不要**平铺成一个 `xxx.api.ts`。
- 页面私有组件放 `pages/{...}/modules/`，不为了「以后可能复用」提到全局 `components/`。
- `components/ui/` 是 shadcn 生成物：**不手改**，需要不同表现就在业务侧包一层或用 `cn()` 传 class。
- `custom_components/` 放本项目自己封装的组件，写法对齐 Element Plus。

---

## 5. API 层写法

以下就是 `services/api/keys/index.ts` 的实际形状，新模块照抄：

```ts
import { apiFetch } from '@/lib/api-client'

// src/services/api/keys/index.ts
import * as Types from './types'

/** 密钥管理 API */

/** 查询密钥列表，条件可能很多，统一走请求体 */
export function list(data: Types.SearchKeyRequest) {
  return apiFetch<Types.SearchKeyResponse>('/v1/key/list', { method: 'post', body: data })
}

/** 查询密钥详情 */
export function info(data: Types.InfoKeyRequest) {
  return apiFetch<Types.InfoKeyResponse>('/v1/key/info', { method: 'post', body: data })
}

/** 新建密钥，响应里带一次性明文 */
export function add(data: Types.AddKeyRequest) {
  return apiFetch<Types.AddKeyResponse>('/v1/key/add', { method: 'post', body: data })
}

/** 修改密钥 */
export function modify(data: Types.ModifyKeyRequest) {
  return apiFetch('/v1/key/modify', { method: 'post', body: data })
}

/** 把密钥改成指定状态 */
export function status(data: Types.StatusKeyRequest) {
  return apiFetch('/v1/key/status', { method: 'post', body: data })
}

/** 删除密钥 */
export function del(data: Types.DeleteKeyRequest) {
  return apiFetch('/v1/key/delete', { method: 'post', body: data })
}
```

约定：

- **函数名固定这几个动词**：`list` / `info` / `add` / `modify` / `status` / `del`（删除用 `del`，不用 `delete`/`remove`）、`init`（下拉选项预取）。查询一律叫 `list`，不要用 `query` / `search` / `page`。
- **改状态是 `status` 不是 `toggle`**：请求里带 `{ id, status }` 明确目标状态，前端自己算 1↔2，后端不做取反。
- **带参数的查询一律 POST + `body`**：`list` / `info` 这类条件可能很多，塞进 query string 会撞长度限制、类型丢失、还得处理编码，统一用请求体。
- **只有「无参数」的只读接口才用 GET**，例如 `user/groups`、`general/urls`。一旦要传条件，就改回 POST，不要为个别接口开先例。
- **GET 绝对不能带请求体**。HTTP 规范没禁止，但浏览器 Fetch API 明确规定 `init.body` 非空且方法为 GET/HEAD 时抛 `TypeError`，`ofetch` / `axios` 都绕不过。
- **`modify` 只带可改字段**：额度、明文、主键之外的只读字段一律不进请求体。密钥页的 `modify` 就是没有 `remain_quota` / `unlimited_quota`，所以编辑弹窗里额度那块是隐藏的。
- **一次性数据只回一次**：`add` 返回 `{ key: "sk-xxx" }`，明文不在任何读接口出现，前端必须当场弹窗让用户保存。
- 每个函数上方一行中文 JSDoc。
- 类型单独放 `types.ts`，命名 `{动词}{对象}Request` / `{动词}{对象}Response`。
- 页面里 `import * as Api`、`import * as Types`，用 `Api.list(...)`。
- 不要绕过 `apiFetch` 直接调 `ofetch` / `fetch`。

### 类型与后端的对应关系

后端有两类模型，前端跟着分：

| 后端                                    | 位置                        | 前端                                   |
| --------------------------------------- | --------------------------- | -------------------------------------- |
| VO（`ApiKey`）                          | `Object/View/{域}/`         | 列表行类型 `IKey`                      |
| DTO（`SearchRequest` / `InfoResponse`） | `Object/DataTransfer/{域}/` | `SearchKeyRequest` / `InfoKeyResponse` |

**两条硬规则：**

1. **`list` 与 `info` 不共用一个类型**。它们要的字段不一样：`list` 只带表格展示的列，`info` 只带编辑表单回填的字段，谁都不做对方的超集。
2. **单对象响应平铺，不要多包一层**。`info` 直接返回 `{ id, name, group, … }`，不写成 `{ key: { … } }`。分页是例外，`{ count, list: VO[] }` 这层包裹是必要的。

### 时间字段

- 后端存的是 **Unix 秒**，前端一律按秒处理，不转 Date 存状态。
- **`-1` 表示永不过期**（`expired_time`），不要用 `0`。判定写 `value === -1`，别写成 `!value`。
- 前端把用户选的「7 天 / 自定义日期」算成**绝对时刻**再提交，后端不做时区推断；反过来读回来的绝对时刻无法还原成「N 天」，编辑弹窗一律落到自定义日期模式。
- 展示走 `lib/format.ts` 的 `formatDateTime` / `formatDate`，空值统一 `/`。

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

### 列表页布局（照 `pages/general/keys/index.vue` 抄）

三段式满高布局，**页面整体不滚动**，只有表体滚动：

```vue
<template>
  <!-- 视口减去顶栏 3.5rem 与内容区内边距 2rem -->
  <div class="flex flex-col h-[calc(100svh-5.5rem)] gap-2">
    <!-- 1. 搜索区：常驻条件一行，次要条件下沉到折叠区 -->
    <Card class="p-4 shadow-none shrink-0 gap-0">
      <div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        …
      </div>
      <div v-show="expanded" class="grid gap-x-4 gap-y-3 mt-3 …">
        …
      </div>
      <div class="flex items-center justify-end gap-2 mt-3">
        <!-- 展开/收起 → 重置 → 查询，三个按钮靠右一组 -->
      </div>
    </Card>

    <!-- 2. 表格区：标题与按钮同一行，占满剩余高度 -->
    <Card class="flex flex-col flex-1 min-h-0 overflow-hidden shadow-none gap-0 py-0">
      <div class="flex items-center justify-between h-12 px-4 shrink-0">
        …
      </div>
      <div class="flex flex-col flex-1 min-h-0 px-4 pb-0">
        <CustomTable height="100%" … />
      </div>
      <div class="grid grid-cols-3 items-center h-12 px-4 shrink-0 border-t">
        …
      </div>
    </Card>

    <!-- 3. 各种弹窗挂最后 -->
  </div>
</template>
```

硬性要求：

- **不加页面标题**（不需要「XX 管理 / 描述」这种 BasicPage 头），省下空间给表格。
- **搜索栏默认收起次要条件**：第一行放最重要的 3–4 个；其余放折叠区，`v-show` 控制。折叠按钮和「重置 / 查询」放在同一行右侧，顺序是 `展开 → 重置 → 查询`。
- **搜索字段紧凑**：`h-8` 输入框 + `text-xs` 标签 + `gap-1`，整块卡片 `p-4`。
- **表格卡片自己管高度**：`flex-1 min-h-0 overflow-hidden`，表头 sticky 由 `CustomTable` 内部处理，`height="100%"` 传进去。
- **分页固定三段**：`grid grid-cols-3 items-center h-12 px-4`，左侧「共 N 条 + 每页条数」、中间页码、右侧留空。三列等分是为了让页码**相对卡片真正居中**，不被左侧内容挤偏。
- **页码**：当前页用 `default` 实心，其余 `ghost`；超过 7 页用省略号收拢。

### 表格硬性要求

- **统一用 `custom_components` 的 `CustomTable` + `Column`**，写法对齐 Element Plus 的 `el-table` / `el-table-column`，不要在页面里手写 `<Table>` 拼装。
- 列在模板里用 `<Column prop="…" label="…" />` 声明；需要自定义渲染时用它的默认插槽 `<template #default="{ row, index, value }">`。
- 需要冻结列时给 `<Column>` 加 `fixed="right"`，并**必须同时给 `width`**——偏移按像素累加，只给 `min-width` 会算不准。
- 加载中、空数据由 `CustomTable` 的 `loading` / `empty-text` 负责，页面不要再写遮罩。翻页也要触发 `loading`，不能静默刷新。
- 分页不由表格组件负责（与 `el-pagination` 的分工一致），页面自己写。
- 状态列用 `Badge` + 语义色，不用纯文字。
- **空值 / 不适用的单元格统一显示 `/`**，不要写「不限」「永不过期」「从未使用」这类文字——表格里文字越长越乱，`/` 一眼就知道是空的。
- **操作列的按钮必须是实体按钮 + 图标**（`outline` / `destructive`），不要用纯文字链接；有多个操作时尺寸统一 `h-7 px-2 text-xs`。

### 危险操作

- **启用 / 禁用、删除、重置这类操作必须 `AlertDialog` 二次确认**，不允许点一下直接调接口。
- 确认文案里写明对象名，并说清后果（「禁用后使用该密钥的调用会立即失败」）。
- 同一类确认用一个受控 `AlertDialog` + `pendingXxx` 状态，不要每行渲染一个。

### 弹窗契约（固定四件套）

```ts
const props = defineProps<{
  modelValue: boolean // 显隐，v-model
  isModify: boolean // 新增 / 修改
  businessKey?: number // 修改时的主键
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void // 提交成功后让父页面刷新
  // 需要回传额外数据时再加，例如新建成功后的明文
}>()
```

- **新建与编辑共用一个弹窗**，靠 `isModify` 分流：标题、描述、提交调用的接口、是否回填详情都跟着变。
- 内部用 `computed` 双向绑定 `visible`，`watch(() => props.modelValue)` 打开时重置表单；编辑模式再拉一次 `info` 回填。
- 详情加载期间**遮住内容区并禁用提交**，防止用户在数据回来前改表单。
- 提交按钮带 loading 态，成功后 `emit('success')` 再关窗。
- 校验用 zod schema，放页面同目录 `validators/`，不在提交函数里手写 if。
- **弹窗定高 + 内容区滚动**：`h-[480px] max-h-[calc(100svh-4rem)]`，外层 `flex flex-col`，头部与底部 `shrink-0`，中间区域 `flex-1 min-h-0 overflow-y-auto`。
- ⚠️ **不要在 `DialogContent` 上加 `relative`**：它靠 `fixed + translate` 居中，`relative` 会顶掉 `fixed` 让弹窗掉到页面底部。需要给内部遮罩定位时，在弹窗**内部**再包一层 `relative`。

### 图标

**业务代码一律用 `@iconify/vue` 的 `<Icon>`**，图标集固定用 lucide：

```vue
<script setup lang="ts">
import { Icon } from '@iconify/vue'
</script>

<template>
  <Icon icon="lucide:wallet" class="size-4" />
</template>
```

- 图标集经 `plugins/iconify/setup.ts` 在启动时 `addCollection` 离线注册，**不发网络请求**，内网与离线环境可用。产物里是一个独立 chunk（lucide 全量，约 110 KB gzip）。
- 只有「名字由外部数据决定」的地方（侧边栏菜单、命令面板）才用 `components/menu-icon.vue` 包一层，它补 `lucide:` 前缀、统一尺寸，并在名字为空时不渲染。
- **不再使用 `~icons/lucide/*` 静态导入**：`unplugin-icons` 已从构建配置里移除。图标名写错时渲染空白、不报错，这是拿「后端随时换图标」换来的代价。
- **`components/ui/**` 例外**：shadcn 生成物内部用的是 `@lucide/vue`，属于上游代码，不手改，也不要为了统一而改它。
- 换图标风格只改 `plugins/iconify/setup.ts` 里注册的集合与 `MenuIcon` 的默认前缀，别一个页面一个风格。
- 不要直接 `import { XxxIcon } from '@lucide/vue'` 写新代码。

### 样式

一律 Tailwind 原子类；条件类合并用 `cn()`（`@/lib/utils`）。不写全局 CSS 覆盖组件库。

---

## 7. 路由与导航

**路由是文件系统生成的**，没有静态路由表：

- `pages/general/keys/index.vue` → `/general/keys`。
- **默认全站都要登录**：`router/guard/auth-guard.ts` 里不再逐页判断，未登录访问任何页面都会被踢到 `/auth/sign-in` 并带 `redirect`。
- **菜单与路由白名单是同一份数据**，在 `router/routes/` 下，元素是 `AppMenuRecord`：

  | 文件               | 作用                                                                    |
  | ------------------ | ----------------------------------------------------------------------- |
  | `public-routes.ts` | 免登录可访问。只放 `/auth` 与 `/errors`，用 `prefix: true` 覆盖整棵子树 |
  | `auth-routes.ts`   | 需要登录的业务菜单，**同时是侧边栏的数据源**                            |

  ```ts
  const keysMenu: AppMenuRecord = {
    id: 12,
    path: '/general/keys',
    meta: { title: 'API 密钥', icon: 'key-round' },
  }
  ```

  记录里带 `id / path / meta.title / meta.icon / meta.isHide / meta.defaultOpen / children`，形状对齐后端将来下发的菜单 VO。守卫顺序是「公开表 → 登录态 → 业务表」，不在 `auth-routes` 里的路径一律按不存在处理，跳 `/errors/404`——文件路由会给 `pages/**/modules/*.vue` 这些私有组件也生成路由，靠这张表挡掉。

- **菜单走 store，每次刷新重新生成一次**：`stores/menu.ts`（结构照搬 wolbachia 的 `useMenuStore`）持有 `menuList` 与 `loaded`。Pinia 是内存状态，刷新后 `loaded` 自然回到 false，于是守卫里的 `await menuStore.load()` 会重新装一遍菜单——这就是「刷新即按当前数据重建侧边栏」。
  - `load()` 目前读本地常量 `auth-routes.ts`；**admin 项目接后端时只改这一行**（`menuList.value = await Api.menus()`），守卫、侧边栏、命令面板都不用动。
  - 退出登录调 `menuStore.reset()`，否则下一个账号会看到上一个账号的菜单。
- **侧边栏与命令面板都从 store 派生**：`constants/sidebar-data.ts` 的 `toNavGroups()` / `useNavGroups()` 把记录转成侧边栏结构，`useSidebarData()` 与 `command-to-page.vue` 都是响应式的。**加一个页面 = 在 `pages/` 建文件 + 在 `auth-routes.ts` 加一条记录**，不要再去动别的菜单文件。
- **图标是字符串进、运行时解析**：菜单记录里 `meta.icon` 只写 iconify 的名字（`wallet`、`key-round`），渲染交给 `components/menu-icon.vue`：

  ```vue
  <MenuIcon :name="menu.icon" />   <!-- 内部是 <Icon icon="lucide:wallet" /> -->
  ```

  整套 lucide 图标集经 `plugins/iconify/setup.ts` 在启动时 `addCollection` 离线注册（单独一个 chunk，约 110 KB gzip），**不发任何网络请求，也不需要前端维护映射表**。后端把某个菜单的图标从 A 改成 B，前端一行都不用动、更不用发版。

- **接入 RBAC 时**把 `auth-routes.ts` 的常量换成后端返回的菜单数组，`toMenuNodes`、侧边栏组件、守卫逻辑都不用动。这也是 admin 项目能直接以本仓为基础的原因。
- 动态路径的页面（如 `pages/[...path].vue` 兜底页）没法写进静态表，用 `<route lang="yaml">` 的 `meta.public: true` 标记。
- 已登录时访问 `/auth/sign-in`、`/auth/sign-in-2`、`/auth/sign-up` 会直接回首页；忘记密码、2FA 不在此列，登录后仍可打开。

---

## 8. 代码风格与提交

格式由 `@antfu/eslint-config` 强制执行，**不要手改格式**：

- 2 空格、单引号、无分号、import 自动排序。
- 改动后跑 `pnpm lint:fix`。
- 非琐碎改动必须 `pnpm build`（`vue-tsc -b && vite build`）通过；`pre-push` 钩子会自动跑。
- `components/ui/**` 已被 eslint 忽略，不用管。

### 提交信息

走 Conventional Commits，只用这些 type：

| type       | 用途                           |
| ---------- | ------------------------------ |
| `feat`     | 新增功能                       |
| `fix`      | 修复缺陷                       |
| `docs`     | 文档变更                       |
| `style`    | 代码格式，不影响功能           |
| `refactor` | 重构，既不是新功能也不是修缺陷 |
| `perf`     | 性能优化                       |
| `test`     | 测试相关                       |
| `build`    | 构建流程、依赖变更             |
| `ci`       | CI 配置与脚本                  |
| `revert`   | 回滚                           |
| `chore`    | 杂项，不影响源码与测试         |
| `breaking` | 破坏性变更                     |

- 格式 `type: 中文简述`，冒号后一个空格，句尾不加句号。
- 一次提交含多类改动时，标题取最主要的一条，其余在正文里逐行写 `type: 描述`。
- 描述写清「改了什么」，不要写「修复 bug」「优化代码」这类看不出内容的空话。

### 测试

本仓有 vitest（脚手架自带）。本项目口径：

- **不新增业务测试**，以浏览器人工点检为准。
- 但**不许弄坏既有测试**；改到 `lib/api-client.ts`、`stores/auth.ts`、`plugins/i18n`、`utils/env.ts` 这些有测试的文件时，同步更新并跑 `pnpm test:run`。

这条是对脚手架原版「核心逻辑必须加测试」的有意收紧，要放开先问。

---

## 9. 待办

| 项                                     | 状态                                        |
| -------------------------------------- | ------------------------------------------- |
| `.env.development`                     | ✅ 已建，指向 `http://localhost:5297`       |
| 图标迁移 iconify + `custom_components` | ✅ 完成，见 §6                              |
| 密钥页（完整增删改查）                 | ✅ 完成，作为参考实现，见 §1                |
| 使用记录页                             | ✅ 完成，只有搜索与表格                     |
| `IResponse` 改造                       | ✅ 已收口为 `{ code, message, data }`       |
| `apiFetch` 剥壳与 `credentials`        | ✅ 已实现，业务失败抛 `ApiBusinessError`    |
| 密钥 / 概览 / 使用记录接口             | ⏳ 后端已就绪，service 仍是假数据           |
| 登录页接 `/v1/auth`                    | ❌ 仍是演示皮肤，接真实接口前必须先做这一项 |
| 演示页与演示侧边栏清理                 | ❌ 未删                                     |

清理演示页、重建侧边栏**都是成批删改**，动手前先确认范围。

---

## 10. 迁移来源对照

`../../new-api/web/src/features/` → 本仓 `pages/`：

| new-api                               | 目标页面                  | 状态                |
| ------------------------------------- | ------------------------- | ------------------- |
| `keys`                                | `pages/general/keys`      | ✅ 已完成，参考实现 |
| `dashboard`                           | `pages/general/dashboard` | 🔄 仅前端假数据     |
| `usage-logs`                          | `pages/general/usage`     | ⬜ 待做             |
| `personal`（钱包/资料/安全）          | `pages/personal/*`        | ⬜ 待做             |
| `playground`                          | `pages/playground`        | ⬜ 已建空页         |
| `channels`                            | 不在本仓（管理员后台）    | —                   |
| `users` / `system-settings`           | 不在本仓（管理员后台）    | —                   |
| `models` / `model-pricing`            | 不在本仓（管理员后台）    | —                   |
| `redemption-codes` / `subscriptions`  | 待定                      | —                   |
| `system-info` / `performance-metrics` | 待定                      | —                   |
| `auth` / `setup`                      | `pages/auth/sign-in`      | 🔄 演示皮肤         |

搬的时候**以它的字段与交互为准**，外观用 shadcn-vue 原生组件。

> 聊天（chat）相关页面已按产品决定移除，不要往回加。

---

## 11. 红线

1. **不碰 `../../new-api/`**，只读参考。
2. **不碰 `../../BrainrotApi.Backend/`**，后端改动另行授权。
3. **不写业务测试**（§8）。
4. **不新增抽象**：不造通用 CRUD 组件、不写 `BasicXxx` 式二次封装、不为「以后扩展」加配置项。
5. **不手改 `components/ui/`**。
6. **未在浏览器里跑通过的，不许说「完成」**：列表、搜索、分页、增改删、错误提示都要真点过。
