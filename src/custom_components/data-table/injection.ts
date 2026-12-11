import type { InjectionKey } from 'vue'

import type { TableColumnRegistry } from './types'

/**
 * `<Column>` 向父表注册自身用的注入键。
 * 与 el-table 的实现思路一致：列组件本身不渲染内容，只把配置和插槽交给父表，
 * 由父表统一渲染表头与单元格，这样列顺序、对齐、排序才能集中管理。
 */
export const TABLE_COLUMN_REGISTRY: InjectionKey<TableColumnRegistry> = Symbol('custom-table-column-registry')

let columnUidSeed = 0

/** 生成递增的列标识，既用作唯一键，也用来保持模板里的声明顺序 */
export function nextColumnUid(): number {
  columnUidSeed += 1
  return columnUidSeed
}
