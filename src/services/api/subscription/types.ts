/**
 * 我的订阅接口契约
 */

/** 订阅状态 */
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled'

/** 订阅来源 */
export type SubscriptionSource = 'order' | 'admin' | 'balance'

/** 一条订阅 */
export interface ISubscription {
  /** 订阅主键 */
  id: number
  /** 套餐标题 */
  plan_title: string
  /** 订阅状态 */
  status: SubscriptionStatus
  /** 本期可用额度总量，0 表示不限 */
  amount_total: number
  /** 本期已消耗额度 */
  amount_used: number
  /** 生效时间，Unix 秒 */
  start_time: number
  /** 到期时间，Unix 秒 */
  end_time: number
  /** 订阅来源 */
  source: SubscriptionSource
  /** 创建时间，Unix 秒 */
  created_at: number
}

/** 查询请求，暂时只有分页 */
export interface SearchSubscriptionRequest {
  /** 当前页码，从 1 开始 */
  page: number
  /** 每页条数 */
  pageSize: number
}

/** 查询响应 */
export interface SearchSubscriptionResponse {
  /** 符合条件的总条数 */
  count: number
  /** 当前页数据 */
  list: ISubscription[]
}
