/**
 * API 密钥接口契约
 *
 * 字段与 `BrainrotApi.Console/Object/View/Key/Key.cs`、`Object/DataTransfer/Key/Key.cs`
 * 一一对应，命名照抄后端 JSON，不做驼峰转换。
 */

/** 令牌状态，数值与后端 TokenStatus 一致 */
export type TokenStatus = 1 | 2

/** 额度状态筛选口径 */
export type QuotaState = 'all' | 'exhausted' | 'available'

/** 列表里的密钥，只带表格需要的字段 */export interface IKey {
  /** 主键 */
  id: number
  /** 密钥名称 */
  name: string
  /** 密钥末四位，用于拼出 sk-…xxxx 的展示形式 */
  hint: string
  /** 状态：1 启用、2 禁用 */
  status: TokenStatus
  /** 分组名称 */
  group: string
  /** 最后一次使用时间，Unix 秒，0 表示从未使用 */
  accessed_time: number
  /** 过期时间，Unix 秒，-1 表示永不过期 */
  expired_time: number
  /** 剩余额度 */
  remain_quota: number
  /** 已用额度 */
  used_quota: number
  /** 是否不限额度 */
  unlimited_quota: boolean
}

/** 搜索请求 */
export interface SearchKeyRequest {
  /** 密钥名称，模糊匹配，空串表示不限 */
  name: string
  /** 状态筛选，null 表示全部 */
  status: TokenStatus | null
  /** 分组筛选，空串表示全部 */
  group: string
  /** 额度状态筛选 */
  quota_state: QuotaState
  /** 当前页码，从 1 开始 */
  page: number
  /** 每页条数 */
  pageSize: number
}

/** 搜索响应 */
export interface SearchKeyResponse {
  /** 符合条件的总条数 */
  count: number
  /** 当前页数据 */
  list: IKey[]
}

/** 详情请求 */
export interface InfoKeyRequest {
  /** 密钥主键 */
  id: number
}

/** 详情响应，只带编辑弹窗回填需要的字段 */
export interface InfoKeyResponse {
  /** 主键 */
  id: number
  /** 密钥名称 */
  name: string
  /** 分组名称 */
  group: string
  /** 过期时间，Unix 秒，-1 表示永不过期 */
  expired_time: number
  /** 允许的模型名列表，空数组表示不限制 */
  model_limits: string[]
  /** IP 白名单，空数组表示不限制 */
  allow_ips: string[]
}

/** 新建密钥请求 */
export interface AddKeyRequest {
  /** 密钥名称 */
  name: string
  /** 额度上限，unlimited_quota 为 true 时忽略 */
  remain_quota: number
  /** 是否不限额度 */
  unlimited_quota: boolean
  /**
   * 过期时刻，Unix 秒，-1 表示永不过期。
   * 由前端按用户选择的时长/日期算成绝对时刻，后端不做时区推断。
   */
  expired_time: number
  /** 允许使用的分组，空串表示跟随用户默认分组 */
  group: string
  /** 允许的模型名列表，空数组表示不限制 */
  model_limits: string[]
  /** IP 白名单，空数组表示不限制 */
  allow_ips: string[]
}

/** 新建密钥响应，明文只在这一次返回 */
export interface AddKeyResponse {
  /** 密钥明文，形如 sk-xxxx */
  key: string
}

/** 修改密钥请求；额度与明文不在可改范围内 */
export interface ModifyKeyRequest {
  /** 密钥主键 */
  id: number
  /** 密钥名称 */
  name: string
  /** 过期时刻，Unix 秒，-1 表示永不过期 */
  expired_time: number
  /** 允许使用的分组，空串表示不修改 */
  group: string
  /** 允许的模型名列表，空数组表示不限制 */
  model_limits: string[]
  /** IP 白名单，空数组表示不限制 */
  allow_ips: string[]
}

/** 切换状态请求 */
export interface StatusKeyRequest {
  /** 密钥主键 */
  id: number
  /** 目标状态 */
  status: TokenStatus
}

/** 删除密钥请求 */
export interface DeleteKeyRequest {
  /** 密钥主键 */
  id: number
}

/** 一条线路的对外地址 */
export interface IApiAddress {
  /** 对外地址，直接展示，不再拼接路径；后端用它作为唯一标识，没有单独的主键 */
  address: string
  /** 线路说明，例如「美东线路」「日本线路」 */
  description: string
}

/** 查询网关地址响应 */
export interface UrlsResponse {
  /** 各条线路，按创建时间升序 */
  list: IApiAddress[]
}
