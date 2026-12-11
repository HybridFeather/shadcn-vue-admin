<script setup lang="ts">
import { Icon } from '@iconify/vue'

/**
 * 菜单图标
 *
 * 吃的是字符串名字（`wallet`、`key-round`），图标在运行时从已注册的图标集里取，
 * 因此后端把某个菜单的图标从 A 改成 B 时，前端一行都不用动、也不用重新发版。
 * 名字写错时渲染成空白，不会抛错拖垮整个侧边栏。
 */
withDefaults(defineProps<{
  /** iconify 图标名，不带图标集前缀 */
  name?: string
  /** 图标集，与后端约定的前缀，默认 lucide */
  set?: string
}>(), {
  set: 'lucide',
})
</script>

<template>
  <Icon v-if="name" :icon="`${set}:${name}`" class="size-4 shrink-0" />
</template>
