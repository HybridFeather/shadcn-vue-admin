/**
 * 概览接口契约
 *
 * 对应后端 `Object/DataTransfer/User/Overview.cs`：一屏数据一次取回，
 * 四块内容同属一个页面、同一次加载、同一批日志。
 */

/** 顶部指标卡 */
export interface IOverviewSummary {
  /** 剩余额度 */
  balance_quota: number
  /** 今日消费额度 */
  today_quota: number
  /** 今日请求数 */
  today_requests: number
  /** 今日消耗 token 数 */
  today_tokens: number
  /** 累计消费额度 */
  total_quota: number
  /** 累计消耗 token 数 */
  total_tokens: number
  /** 今日成功请求数 */
  today_success_requests: number
  /** 今日失败请求数 */
  today_failed_requests: number
  /** 今日平均耗时，单位秒 */
  today_avg_seconds: number
}

/** 趋势图的一个数据点，按自然日聚合 */
export interface ITrendPoint {
  /** 日期，YYYY-MM-DD */
  date: string
  /** 当日请求数 */
  requests: number
  /** 当日消耗 token */
  tokens: number
  /** 当日消费额度 */
  quota: number
}

/** 单个模型的用量汇总 */
export interface IModelUsage {
  /** 模型名称 */
  model_name: string
  /** 消费额度 */
  quota: number
  /** 消耗 token */
  tokens: number
  /** 请求数 */
  requests: number
}

/** 最近一条请求记录 */
export interface IRecentRequest {
  /** 日志主键 */
  id: number
  /** 发生时间，Unix 秒 */
  created_at: number
  /** 模型名称 */
  model_name: string
  /** 使用的令牌名称 */
  token_name: string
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
  /** 是否成功 */
  success: boolean
}

/** 概览响应 */
export interface IOverviewResponse {
  /** 顶部指标卡 */
  summary: IOverviewSummary
  /** 按日期升序排列的用量趋势 */
  trend: ITrendPoint[]
  /** 各模型用量，按消费额度降序 */
  models: IModelUsage[]
  /** 最近请求，最新在前 */
  recent: IRecentRequest[]
}
