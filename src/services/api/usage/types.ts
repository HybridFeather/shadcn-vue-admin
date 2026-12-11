/**
 * 使用记录接口契约
 *
 * 只查询消费日志（type = 2），不含充值、登录、管理这类事件。
 * 字段与后端 `logs` 表一致，命名照抄 JSON。
 */

/** 一条使用记录 */
export interface IUsageLog {
  /** 日志主键 */
  id: number
  /** 发生时间，Unix 秒 */
  created_at: number
  /** 令牌名称 */
  token_name: string
  /** 模型名称 */
  model_name: string
  /** 分组名称 */
  group: string
  /** 输入 token */
  prompt_tokens: number
  /** 输出 token */
  completion_tokens: number
  /** 消费额度 */
  quota: number
  /** 耗时，单位秒 */
  use_time: number
  /** 是否为流式调用 */
  is_stream: boolean
}

/** 搜索请求 */
export interface SearchUsageRequest {
  /** 令牌名称，模糊匹配，空串表示不限 */
  token_name: string
  /** 模型名称，空串表示不限 */
  model_name: string
  /** 分组名称，空串表示不限 */
  group: string
  /** 起始时间，Unix 秒，0 表示不限 */
  start_time: number
  /** 结束时间，Unix 秒，0 表示不限 */
  end_time: number
  /** 当前页码，从 1 开始 */
  page: number
  /** 每页条数 */
  pageSize: number
}

/** 搜索响应 */
export interface SearchUsageResponse {
  /** 符合条件的总条数 */
  count: number
  /** 当前页数据 */
  list: IUsageLog[]
}
