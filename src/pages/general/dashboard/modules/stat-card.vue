<script setup lang="ts">
import { Icon } from '@iconify/vue'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

defineProps<{
  /** 指标名称 */
  title: string
  /** 指标值，已格式化 */
  value: string
  /** 补充说明，可空 */
  hint?: string
  /** 左上角 iconify 图标名，如 `activity` */
  icon?: string
  /** 强调样式，用于余额这类最重要的指标 */
  highlight?: boolean
  /** 是否处于加载态 */
  loading?: boolean
}>()
</script>

<template>
  <Card class="shadow-none" :class="[highlight ? 'ring-primary/25 bg-primary/[0.03]' : '']">
    <CardContent class="flex flex-col gap-3 p-4">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">{{ title }}</span>
        <Icon v-if="icon" :icon="`lucide:${icon}`" class="size-4 text-muted-foreground/70" />
      </div>

      <Skeleton v-if="loading" class="h-7 w-24" />
      <div v-else class="text-2xl font-semibold leading-none tracking-tight">
        {{ value }}
      </div>

      <Skeleton v-if="loading && hint" class="h-3 w-16" />
      <span v-else-if="hint" class="text-xs text-muted-foreground">{{ hint }}</span>
    </CardContent>
  </Card>
</template>
