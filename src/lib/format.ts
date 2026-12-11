/**
 * 通用数值与时间格式化
 *
 * 额度换算沿用 new-api 的默认口径：500000 额度 = 1 货币单位。
 * 若后续要按实际倍率或货币符号调整，只改这里的两个常量。
 */

/** 多少额度记作 1 个货币单位 */
const QUOTA_PER_UNIT = 500_000

/** 货币符号 */
const CURRENCY_SYMBOL = '$'

/** 额度 → 金额，例如 845200 → $1.69 */
export function formatQuota(quota: number): string {
  const amount = quota / QUOTA_PER_UNIT
  // 金额较小，保留两位小数；超过一万不再显示小数，避免卡片过宽
  return amount >= 10_000
    ? `${CURRENCY_SYMBOL}${Math.round(amount).toLocaleString('en-US')}`
    : `${CURRENCY_SYMBOL}${amount.toFixed(2)}`
}

/** 紧凑数字，例如 482300 → 482.3k */
export function formatTokens(value: number): string {
  if (value >= 1_000_000_000)
    return `${(value / 1_000_000_000).toFixed(1)}B`
  if (value >= 1_000_000)
    return `${(value / 1_000_000).toFixed(1)}M`
  if (value >= 1_000)
    return `${(value / 1_000).toFixed(1)}k`
  return String(value)
}

/** 千分位整数 */
export function formatNumber(value: number): string {
  return value.toLocaleString('en-US')
}

/** 耗时，例如 3.2 → 3.2s */
export function formatSeconds(value: number): string {
  return value >= 60 ? `${(value / 60).toFixed(1)}m` : `${value.toFixed(1)}s`
}

/** 成功率，0 请求时返回 '—' */
export function formatSuccessRate(success: number, failed: number): string {
  const total = success + failed
  if (total === 0)
    return '—'
  return `${((success / total) * 100).toFixed(1)}%`
}

/** Unix 秒 → 相对时间，例如 3 分钟前 */
export function formatRelativeTime(unixSeconds: number): string {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - unixSeconds)
  if (diff < 60)
    return `${diff} 秒前`
  if (diff < 3600)
    return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400)
    return `${Math.floor(diff / 3600)} 小时前`
  return `${Math.floor(diff / 86400)} 天前`
}

/** Unix 秒 → YYYY-MM-DD HH:mm，0 视为未设置 */
export function formatDateTime(unixSeconds: number): string {
  if (!unixSeconds)
    return '—'
  const d = new Date(unixSeconds * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Unix 秒 → YYYY-MM-DD，0 视为未设置 */
export function formatDate(unixSeconds: number): string {
  if (!unixSeconds)
    return '—'
  const d = new Date(unixSeconds * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** YYYY-MM-DD → M月D日，用于图表横轴 */
export function formatShortDate(date: string): string {
  const [, month, day] = date.split('-')
  return `${Number(month)}月${Number(day)}日`
}
