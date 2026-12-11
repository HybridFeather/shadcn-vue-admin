/**
 * 用户相关接口契约
 */

/** 查询用户可用分组响应 */
export type GroupsResponse = string[]

/** 会话状态：每次刷新页面调一次，确认令牌有效并取回账号信息 */
export interface StatusResponse {
  /** 登录用户名，不可修改 */
  username: string
  /** 昵称，可修改 */
  display_name: string
  /** 邮箱，登录凭据，不可修改 */
  email: string
}

/** 钱包信息 */
export interface WalletResponse {
  /** 剩余额度 */
  balance_quota: number
  /** 累计已用额度 */
  used_quota: number
}

/**
 * 调用网关所需的地址列表
 *
 * 已随接口挪到密钥域，见 `services/api/keys`。
 */
