/**
 * 登录与会话接口契约
 */

/** 登录请求 */
export interface LoginRequest {
  /** 用户名，也允许填邮箱 */
  username: string
  /** 明文密码 */
  password: string
}

/** 登录用户的基本信息 */
export interface AuthUser {
  id: number
  username: string
  display_name: string
  role_id: number
  status: number
  email: string
  quota: number
  used_quota: number
  request_count: number
  setting: string
}

/** 会话信息 */
export interface AuthSession {
  sid: string
  current: boolean
  login_method: string
  ip: string
  user_agent: string
  created_at: number
  last_active_at: number
  expires_at: number
}

/** 登录 / 刷新 / 两步验证共用的响应 */
export interface LoginResponse {
  /** 访问令牌 */
  access_token: string
  token_type: string
  /** 访问令牌过期时间，Unix 秒 */
  access_expires_at: number
  session: AuthSession
  user: AuthUser
  /** 为 true 时这次不发会话，要先验两步验证码 */
  requires_2fa: boolean
  /** 登录流程令牌，验两步验证码时原样带回 */
  flow_token: string
  /** 登录流程过期时间，Unix 秒 */
  flow_expires_at: number
}

/** 两步验证码提交 */
export interface TwoFactorVerifyRequest {
  flow_token: string
  /** 6 位验证码 */
  code: string
}

/** 退出登录响应 */
export interface LogoutResponse {
  revoked_sid: string
  cookie_cleared: boolean
}
