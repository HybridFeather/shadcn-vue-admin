import z from 'zod'

export const EnvSchema = z.object({
  /**
   * 后端地址。
   *
   * 留空表示同源：开发时由 Vite 代理、线上由 nginx 反代转发 /api。
   * 也可以填完整 URL 直连，此时必须处理跨站 Cookie 与 CORS。
   */
  VITE_SERVER_API_URL: z.union([z.literal(''), z.url()]).default(''),
  VITE_SERVER_API_PREFIX: z.string(),
  VITE_SERVER_API_TIMEOUT: z.coerce.number().default(5000),
})

export type env = z.infer<typeof EnvSchema>
