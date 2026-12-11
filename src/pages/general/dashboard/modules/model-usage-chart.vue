<script setup lang="ts">
import { VisDonut, VisSingleContainer } from '@unovis/vue'
import { computed } from 'vue'

import type { IModelUsage } from '@/services/api/dashboard/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatQuota } from '@/lib/format'

const props = defineProps<{
  /** 各模型用量 */
  models: IModelUsage[]
  /** 是否加载中 */
  loading?: boolean
}>()

/** 环形图配色，与页面主色（靛蓝）同族，保证深浅色下都可辨 */
const PALETTE = [
  '#6366f1',
  '#8b5cf6',
  '#0ea5e9',
  '#14b8a6',
  '#f59e0b',
  '#94a3b8',
]

const totalQuota = computed(() => props.models.reduce((sum, item) => sum + item.quota, 0))

const valueAccessor = (d: IModelUsage) => d.quota
const colorAccessor = (d: IModelUsage) => PALETTE[props.models.indexOf(d) % PALETTE.length]

/** 图例数据：颜色、占比与金额 */
const legend = computed(() =>
  props.models.map((item, index) => ({
    ...item,
    color: PALETTE[index % PALETTE.length],
    percent: totalQuota.value > 0 ? (item.quota / totalQuota.value) * 100 : 0,
  })),
)
</script>

<template>
  <Card class="shadow-none">
    <CardHeader class="pb-2">
      <CardTitle class="text-base">
        模型消费占比
      </CardTitle>
      <span class="text-xs text-muted-foreground">
        合计 {{ formatQuota(totalQuota) }}
      </span>
    </CardHeader>

    <CardContent class="pb-4">
      <Skeleton v-if="loading" class="h-[180px] w-full" />
      <template v-else>
        <VisSingleContainer :data="models" :margin="{ top: 4, bottom: 4, left: 4, right: 4 }" class="h-[180px]">
          <VisDonut
            :value="valueAccessor"
            :color="colorAccessor"
            :arc-width="28"
            :corner-radius="2"
            :pad-angle="0.015"
          />
        </VisSingleContainer>

        <ul class="grid gap-2 mt-4">
          <li v-for="item in legend" :key="item.model_name" class="flex items-center gap-2 text-xs">
            <span class="rounded-full size-2 shrink-0" :style="{ backgroundColor: item.color }" />
            <span class="truncate">{{ item.model_name }}</span>
            <span class="ml-auto text-muted-foreground tabular-nums">{{ item.percent.toFixed(1) }}%</span>
            <span class="w-16 text-right tabular-nums">{{ formatQuota(item.quota) }}</span>
          </li>
        </ul>
      </template>
    </CardContent>
  </Card>
</template>
