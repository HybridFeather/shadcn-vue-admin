<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue'

import { Checkbox } from '@/components/ui/checkbox'
import { Spinner } from '@/components/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { TableAlign, TableColumnEntry, TableSortState } from './types'

import CellRender from './cell-render.vue'
import { TABLE_COLUMN_REGISTRY } from './injection'

const tableProps = withDefaults(defineProps<{
  /** 表格数据 */
  data: Record<string, any>[]
  /** 行主键字段名或取值函数，多选时必填 */
  rowKey?: string | ((row: any) => string | number)
  /** 是否显示纵向表格线 */
  border?: boolean
  /** 是否显示斑马纹 */
  stripe?: boolean
  /** 固定高度，设置后表头固定、表体滚动 */
  height?: number | string
  /** 是否加载中 */
  loading?: boolean
  /** 空数据文案 */
  emptyText?: string
  /** 已选行的主键，配合 v-model:selection */
  selection?: (string | number)[]
}>(), {
  border: false,
  stripe: false,
  loading: false,
  emptyText: '暂无数据',
  selection: () => [],
})

const emit = defineEmits<{
  (e: 'update:selection', keys: (string | number)[]): void
  (e: 'selectionChange', rows: any[]): void
  (e: 'rowClick', row: any, index: number): void
  (e: 'sortChange', state: TableSortState): void
}>()

/* ---------------- 列注册 ---------------- */

const columns = ref<TableColumnEntry[]>([])

provide(TABLE_COLUMN_REGISTRY, {
  register(entry: TableColumnEntry) {
    // 按 uid 升序，保证渲染顺序与模板里的声明顺序一致
    const next = [...columns.value, entry].sort((a, b) => a.uid - b.uid)
    columns.value = next
  },
  unregister(uid: number) {
    columns.value = columns.value.filter(item => item.uid !== uid)
  },
})

/* ---------------- 取值 ---------------- */

/** 按 a.b 路径取字段值 */
function getValue(row: any, path?: string): any {
  if (!path)
    return ''
  return path.split('.').reduce<any>((acc, key) => (acc == null ? acc : acc[key]), row)
}

/** 计算行主键 */
function getRowKey(row: any, index: number): string | number {
  if (typeof tableProps.rowKey === 'function')
    return tableProps.rowKey(row)
  if (typeof tableProps.rowKey === 'string')
    return getValue(row, tableProps.rowKey)
  return index
}

/* ---------------- 尺寸与对齐 ---------------- */

function toCssSize(value?: number | string): string | undefined {
  if (value === undefined)
    return undefined
  return typeof value === 'number' ? `${value}px` : value
}

const containerStyle = computed(() => ({ height: toCssSize(tableProps.height) }))

const ALIGN_CLASS: Record<TableAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

function alignOf(entry: TableColumnEntry) {
  return ALIGN_CLASS[entry.props.align ?? 'left']
}

function headerAlignOf(entry: TableColumnEntry) {
  return ALIGN_CLASS[entry.props.headerAlign ?? entry.props.align ?? 'left']
}

function columnStyle(entry: TableColumnEntry) {
  const style: Record<string, string> = {}
  const width = toCssSize(entry.props.width)
  const minWidth = toCssSize(entry.props.minWidth)
  if (width)
    style.width = width
  if (minWidth)
    style.minWidth = minWidth
  return style
}

/* ---------------- 冻结列 ---------------- */

/** 取列的像素宽度，用于累加冻结列的偏移；没有显式宽度时按 0 处理 */
function widthPx(entry: TableColumnEntry): number {
  const raw = entry.props.width
  if (typeof raw === 'number')
    return raw
  if (typeof raw === 'string' && raw.endsWith('px'))
    return Number(raw.slice(0, -2))
  const min = entry.props.minWidth
  if (typeof min === 'number')
    return min
  if (typeof min === 'string' && min.endsWith('px'))
    return Number(min.slice(0, -2))
  return 0
}

/**
 * 计算每个冻结列距离容器边缘的偏移。
 * 从右往左累加右侧冻结列的宽度，从左往右累加左侧冻结列的宽度，
 * 与 el-table 的 fixed 列定位方式一致。
 */
const fixedOffsets = computed(() => {
  const left = new Map<number, number>()
  const right = new Map<number, number>()

  let acc = 0
  for (const entry of columns.value) {
    if (entry.props.fixed === 'left') {
      left.set(entry.uid, acc)
      acc += widthPx(entry)
    }
  }

  acc = 0
  for (let index = columns.value.length - 1; index >= 0; index -= 1) {
    const entry = columns.value[index]!
    if (entry.props.fixed === 'right') {
      right.set(entry.uid, acc)
      acc += widthPx(entry)
    }
  }

  return { left, right }
})

/** 冻结列的定位样式，表头与单元格共用；表头层级要高过表体 */
function fixedStyle(entry: TableColumnEntry, isHeader: boolean) {
  const side = entry.props.fixed
  if (!side)
    return {} as Record<string, string>

  const offset = side === 'left'
    ? fixedOffsets.value.left.get(entry.uid) ?? 0
    : fixedOffsets.value.right.get(entry.uid) ?? 0

  return {
    position: 'sticky',
    [side]: `${offset}px`,
    zIndex: isHeader ? '30' : '12',
  } as Record<string, string>
}

/** 冻结列必须有实心底色，否则滚动内容会从下面透出来 */
function fixedClass(entry: TableColumnEntry, isHeader: boolean) {
  const side = entry.props.fixed
  if (!side)
    return ''
  const shade = isHeader
    ? 'bg-muted'
    : 'bg-card'
  const shadow = side === 'right'
    ? 'shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.18)]'
    : 'shadow-[6px_0_6px_-6px_rgba(0,0,0,0.18)]'
  return `${shade} ${shadow}`
}

/* ---------------- 排序 ---------------- */

const sortState = ref<TableSortState>({ prop: undefined, order: null })

function toggleSort(entry: TableColumnEntry) {
  const { sortable, prop } = entry.props
  if (!sortable || !prop)
    return

  const isCurrent = sortState.value.prop === prop
  const currentOrder = sortState.value.order

  let nextOrder: TableSortState['order']
  if (!isCurrent || currentOrder === null)
    nextOrder = 'asc'
  else if (currentOrder === 'asc')
    nextOrder = 'desc'
  else
    nextOrder = null

  sortState.value = { prop: nextOrder ? prop : undefined, order: nextOrder }
  emit('sortChange', sortState.value)
}

const displayData = computed<any[]>(() => {
  const { prop, order } = sortState.value
  if (!prop || !order)
    return tableProps.data

  const factor = order === 'asc' ? 1 : -1
  return [...tableProps.data].sort((a, b) => {
    const left = getValue(a, prop)
    const right = getValue(b, prop)
    if (left === right)
      return 0
    if (left == null)
      return 1
    if (right == null)
      return -1
    if (typeof left === 'number' && typeof right === 'number')
      return (left - right) * factor
    return String(left).localeCompare(String(right)) * factor
  })
})

/* ---------------- 多选 ---------------- */

const selectedKeys = ref<(string | number)[]>([...(tableProps.selection ?? [])])

watch(() => tableProps.selection, (next) => {
  selectedKeys.value = [...(next ?? [])]
}, { deep: true })

const allSelected = computed(() =>
  displayData.value.length > 0
  && displayData.value.every((row, index) => selectedKeys.value.includes(getRowKey(row, index))),
)

const someSelected = computed(() =>
  !allSelected.value
  && displayData.value.some((row, index) => selectedKeys.value.includes(getRowKey(row, index))),
)

function commitSelection(keys: (string | number)[]) {
  selectedKeys.value = keys
  const rows = displayData.value.filter((row, index) => keys.includes(getRowKey(row, index)))
  emit('update:selection', keys)
  emit('selectionChange', rows)
}

function toggleRow(row: any, index: number) {
  const key = getRowKey(row, index)
  const next = selectedKeys.value.includes(key)
    ? selectedKeys.value.filter(item => item !== key)
    : [...selectedKeys.value, key]
  commitSelection(next)
}

function toggleAll() {
  commitSelection(allSelected.value ? [] : displayData.value.map((row, index) => getRowKey(row, index)))
}

function isRowSelected(row: any, index: number) {
  return selectedKeys.value.includes(getRowKey(row, index))
}

/* ---------------- 单元格文本 ---------------- */

function cellText(row: any, entry: TableColumnEntry, index: number): string {
  const value = getValue(row, entry.props.prop)
  const formatter = entry.props.formatter
  if (formatter)
    return formatter(row, value, index)
  return value == null ? '' : String(value)
}

function cellScope(row: any, entry: TableColumnEntry, index: number) {
  return { row, index, value: getValue(row, entry.props.prop) }
}
</script>

<template>
  <div class="relative flex flex-col min-h-0" :style="containerStyle">
    <!-- 隐藏容器：用于挂载 <Column> 子组件，使它们完成注册；
         列的内容由本组件统一渲染，这个容器不产生可见内容。 -->
    <div class="hidden" aria-hidden="true">
      <slot />
    </div>

    <!-- height 生效时由这里承担滚动，表头 sticky 固定在顶部。
         shadcn 的 Table 内部还有一个 overflow-auto 包装层，它会把 sticky 的
         参照系抢走，导致表头钉不住，这里强制它 overflow-visible，让唯一的滚动容器是本层。 -->
    <div class="flex-1 min-h-0 overflow-auto [&_[data-slot=table-container]]:overflow-visible">
      <Table class="text-sm border-separate border-spacing-0">
        <TableHeader>
          <TableRow class="hover:bg-transparent">
            <TableHead
              v-for="entry in columns"
              :key="entry.uid"
              :style="[columnStyle(entry), fixedStyle(entry, true)]"
              :class="cn(
                'sticky top-0 z-10 h-9 font-medium whitespace-nowrap bg-muted',
                headerAlignOf(entry),
                entry.props.type === 'selection' && 'w-10',
                tableProps.border && 'border-r last:border-r-0',
                fixedClass(entry, true),
              )"
            >
              <template v-if="entry.props.type === 'selection'">
                <Checkbox
                  :model-value="allSelected ? true : someSelected ? 'indeterminate' : false"
                  aria-label="全选"
                  @update:model-value="toggleAll"
                />
              </template>
              <template v-else-if="entry.props.type === 'index'">
                {{ entry.props.label ?? '#' }}
              </template>
              <template v-else>
                <button
                  v-if="entry.props.sortable"
                  type="button"
                  class="inline-flex items-center gap-1 transition-colors cursor-pointer hover:text-foreground"
                  @click="toggleSort(entry)"
                >
                  {{ entry.props.label }}
                  <Icon
                    :icon="`lucide:${sortState.prop === entry.props.prop && sortState.order === 'asc'
                      ? 'arrow-up'
                      : sortState.prop === entry.props.prop && sortState.order === 'desc'
                        ? 'arrow-down'
                        : 'chevrons-up-down'}`"
                    class="size-3.5"
                    :class="sortState.prop === entry.props.prop && sortState.order ? 'text-foreground' : 'text-muted-foreground/60'"
                  />
                </button>
                <span v-else>{{ entry.props.label }}</span>
              </template>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <TableRow
            v-for="(row, index) in displayData"
            :key="getRowKey(row, index)"
            :class="cn('cursor-default', tableProps.stripe && 'odd:bg-muted/30')"
            @click="emit('rowClick', row, index)"
          >
            <TableCell
              v-for="entry in columns"
              :key="entry.uid"
              :style="[columnStyle(entry), fixedStyle(entry, false)]"
              :class="cn(
                alignOf(entry),
                entry.props.type === 'selection' && 'w-10',
                tableProps.border && 'border-r last:border-r-0',
                fixedClass(entry, false),
              )"
            >
              <template v-if="entry.props.type === 'selection'">
                <Checkbox
                  :model-value="isRowSelected(row, index)"
                  aria-label="选择该行"
                  @update:model-value="toggleRow(row, index)"
                  @click.stop
                />
              </template>
              <template v-else-if="entry.props.type === 'index'">
                {{ index + 1 }}
              </template>
              <template v-else-if="entry.slots.default">
                <CellRender :render="entry.slots.default" :scope="cellScope(row, entry, index)" />
              </template>
              <template v-else-if="entry.props.showOverflowTooltip">
                <span class="block overflow-hidden whitespace-nowrap text-ellipsis" :title="cellText(row, entry, index)">
                  {{ cellText(row, entry, index) }}
                </span>
              </template>
              <template v-else>
                {{ cellText(row, entry, index) }}
              </template>
            </TableCell>
          </TableRow>

          <TableRow v-if="!tableProps.loading && displayData.length === 0" class="hover:bg-transparent">
            <TableCell :colspan="columns.length || 1" class="py-16 text-center text-muted-foreground">
              <slot name="empty">
                {{ tableProps.emptyText }}
              </slot>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- 加载遮罩，覆盖表体不动表头 -->
    <div
      v-if="tableProps.loading"
      class="absolute inset-0 z-20 grid place-items-center bg-background/60 backdrop-blur-[1px]"
    >
      <Spinner class="size-6 text-muted-foreground" />
    </div>
  </div>
</template>
