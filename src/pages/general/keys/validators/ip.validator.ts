/**
 * IP / CIDR 合法性校验
 *
 * 支持：单个 IPv4、单个 IPv6、IPv4 CIDR、IPv6 CIDR。
 * 前缀长度按地址族分别限制在 0–32 / 0–128。
 */

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)$/

const IPV6 = /^(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,7}:|(?:[0-9a-f]{1,4}:){1,6}:[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){1,5}(?::[0-9a-f]{1,4}){1,2}|(?:[0-9a-f]{1,4}:){1,4}(?::[0-9a-f]{1,4}){1,3}|(?:[0-9a-f]{1,4}:){1,3}(?::[0-9a-f]{1,4}){1,4}|(?:[0-9a-f]{1,4}:){1,2}(?::[0-9a-f]{1,4}){1,5}|[0-9a-f]{1,4}:(?::[0-9a-f]{1,4}){1,6}|:(?:(?::[0-9a-f]{1,4}){1,7}|:))$/i

/** 判断是否为合法的 IP 或 CIDR 网段 */
export function isValidIpOrCidr(input: string): boolean {
  const parts = input.split('/')
  if (parts.length > 2)
    return false

  const address = parts[0]?.trim() ?? ''
  const prefix = parts[1]?.trim()

  const isV4 = IPV4.test(address)
  const isV6 = IPV6.test(address)

  // 不带前缀时，只接受合法的单地址
  if (prefix === undefined)
    return isV4 || isV6

  // 带前缀时，前缀必须是纯数字并且落在对应地址族的范围内
  if (!/^\d{1,3}$/.test(prefix))
    return false

  const length = Number(prefix)
  if (isV4)
    return length >= 0 && length <= 32
  if (isV6)
    return length >= 0 && length <= 128
  return false
}
