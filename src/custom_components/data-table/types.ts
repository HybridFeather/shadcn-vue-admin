/**
 * 自定义表格的类型定义
 *
 * 写法对齐 Element Plus：列通过子组件 `<Column>` 在模板里声明，
 * 属性名沿用 el-table-column 的命名习惯。
 */

import type { Slot } from 'vue'

/** 单元格对齐方式 */
export type TableAlign = 'left' | 'center' | 'right'

/** 列类型：普通列、序号列、多选列 */
export type TableColumnType = 'index' | 'selection'

/** `<Column>` 接受的属性，命名对齐 el-table-column */
export interface TableColumnProps {
  /** 列类型，缺省为普通数据列 */
  type?: TableColumnType
  /** 字段名，支持 a.b 形式的多级路径 */
  prop?: string
  /** 列标题 */
  label?: string
  /** 固定宽度，数字按 px 处理 */
  width?: number | string
  /** 最小宽度，数字按 px 处理 */
  minWidth?: number | string
  /** 单元格对齐，默认 left */
  align?: TableAlign
  /** 表头对齐，缺省跟随 align */
  headerAlign?: TableAlign
  /**
   * 冻结列，横向滚动时固定在左侧或右侧。
   * 需要配合显式 width 使用，min-width 算不出准确偏移。
   */
  fixed?: 'left' | 'right'
  /** 是否可排序，点击表头在升序 / 降序 / 无序之间切换 */
  sortable?: boolean
  /** 内容超出时省略，并把完整内容放到 title 上 */
  showOverflowTooltip?: boolean
  /** 纯文本格式化，默认插槽优先级更高 */
  formatter?: (row: any, value: any, index: number) => string
}

/** 父表内部维护的列注册项 */
export interface TableColumnEntry {
  /** 稳定且递增的标识，同时用于保持列的声明顺序 */
  uid: number
  /** 列的实时属性 */
  props: Readonly<TableColumnProps>
  /** 列上声明的插槽 */
  slots: Readonly<Record<string, Slot | undefined>>
}

/** 父表通过 provide 暴露给 `<Column>` 的注册入口 */
export interface TableColumnRegistry {
  register: (entry: TableColumnEntry) => void
  unregister: (uid: number) => void
}

/** 排序状态 */
export interface TableSortState {
  /** 参与排序的字段 */
  prop?: string
  /** 排序方向，null 表示未排序 */
  order: 'asc' | 'desc' | null
}
