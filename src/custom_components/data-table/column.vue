<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, useSlots } from 'vue'

import type { TableColumnProps } from './types'

import { nextColumnUid, TABLE_COLUMN_REGISTRY } from './injection'

/**
 * 列声明组件，用法对齐 `el-table-column`：
 *
 * <CustomTable :data="rows">
 *   <Column prop="name" label="名称" />
 *   <Column prop="status" label="状态">
 *     <template #default="{ row }">…</template>
 *   </Column>
 * </CustomTable>
 *
 * 自身不渲染内容，只在挂载时把 props 与插槽注册给父表。
 */
const props = defineProps<TableColumnProps>()

const slots = useSlots()
const registry = inject(TABLE_COLUMN_REGISTRY, null)

if (!registry) {
  throw new Error('<Column> 必须作为 <CustomTable> 的直接子节点使用')
}

const uid = nextColumnUid()

onMounted(() => {
  registry.register({ uid, props, slots })
})

onBeforeUnmount(() => {
  registry.unregister(uid)
})
</script>

<template>
  <!-- 列组件不产生可见内容，实际渲染由父表完成 -->
  <span v-if="false" />
</template>
