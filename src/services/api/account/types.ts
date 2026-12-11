/**
 * 账户设置接口契约
 */

/** 个人资料 */
export interface ProfileInfo {
  /** 登录用户名，不可修改 */
  username: string
  /** 昵称，可修改 */
  display_name: string
  /** 邮箱，登录凭据，不可修改 */
  email: string
}

/** 修改个人资料请求；用户名与邮箱作为登录凭据，不在可改范围内 */
export interface UpdateProfileRequest {
  /** 昵称 */
  display_name: string
}

/** 修改密码请求 */
export interface ChangePasswordRequest {
  /** 当前密码 */
  current_password: string
  /** 新密码 */
  new_password: string
}
