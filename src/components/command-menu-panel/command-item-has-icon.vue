<script setup lang="ts">
import { MilestoneIcon } from '@lucide/vue'

import MenuIcon from '@/components/menu-icon.vue'

const { icon } = defineProps<{
  name: string
  /** iconify 图标名，与侧边栏一致，运行时解析 */
  icon?: string
}>()
</script>

<template>
  <div class="flex items-center gap-2">
    <MenuIcon v-if="icon" :name="icon" />
    <MilestoneIcon v-else class="size-4" />
    {{ name }}
  </div>
</template>
