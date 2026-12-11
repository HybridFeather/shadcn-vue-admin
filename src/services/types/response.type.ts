/**
 * 后端统一响应外壳
 *
 * `code === 0` 表示成功，非 0 表示业务失败（目前统一为 1），
 * 失败原因放在 `message` 里，前端直接取来提示。
 */
export interface IResponse<T> {
  code: number
  message: string
  data: T | null
}

export interface IPaginationRequestQuery {
  page?: number
  pageSize?: number
}

export type IRequestQuery<T extends Record<string, any>> = {
  page?: number
  pageSize?: number
} & {
  [K in keyof T]?: T[K]
}
