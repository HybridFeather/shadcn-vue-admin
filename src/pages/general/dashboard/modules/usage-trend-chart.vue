<script setup lang="ts">
import { VisArea, VisAxis, VisLine, VisXYContainer } from '@unovis/vue'
import { computed } from 'vue'

import type { ITrendPoint } from '@/services/api/dashboard/types'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatQuota, formatShortDate } from '@/lib/format'

const props = defineProps<{
  /** 趋势数据点，固定为近 7 天的消费额度 */
  points: ITrendPoint[]
  /** 是否加载中 */
  loading?: boolean
}>()

/** 图表内部使用的数据点：补一个数值型时间戳供坐标轴用 */
interface IChartPoint extends ITrendPoint {
  ts: number
}

const chartData = computed<IChartPoint[]>(() =>
  props.points.map(point => ({ ...point, ts: new Date(point.date).getTime() })),
)

// vue-tsc 对模板内联的箭头函数容易误推断，这里统一提到脚本里
const xAccessor = (d: IChartPoint) => d.ts
const yAccessor = (d: IChartPoint) => d.quota
const areaColor = () => 'url(#dashboardTrendFill)'
const lineColor = () => '#6366f1'
const tickFormat = (value: number | Date) => formatShortDate(new Date(value).toISOString().slice(0, 10))

const svgDefs = `
  <linearGradient id="dashboardTrendFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#6366f1" stop-opacity="0.35" />
    <stop offset="100%" stop-color="#6366f1" stop-opacity="0.02" />
  </linearGradient>
`

/** 顶部显示的区间合计 */
const summaryText = computed(() => {
  const total = props.points.reduce((sum, point) => sum + point.quota, 0)
  return `近 7 天消费合计 ${formatQuota(total)}`
})
</script>

<template>
  <Card class="shadow-none">
    <CardHeader class="pb-2">
      <CardTitle class="text-base">
        用量趋势
      </CardTitle>
      <span class="text-xs text-muted-foreground">{{ summaryText }}</span>
    </CardHeader>

    <CardContent class="px-2 pb-4">
      <Skeleton v-if="loading" class="h-[240px] w-full" />
      <VisXYContainer
        v-else
        :data="chartData"
        :svg-defs="svgDefs"
        :margin="{ left: -24, right: 12, top: 8, bottom: 0 }"
        class="h-[240px]"
      >
        <VisArea
          :x="xAccessor"
          :y="yAccessor"
          :color="areaColor"
          :opacity="1"
        />
        <VisLine
          :x="xAccessor"
          :y="yAccessor"
          :color="lineColor"
          :line-width="1.5"
        />
        <VisAxis
          type="x"
          :x="xAccessor"
          :tick-line="false"
          :domain-line="false"
          :grid-line="false"
          :num-ticks="7"
          :tick-format="tickFormat"
        />
        <VisAxis
          type="y"
          :num-ticks="3"
          :tick-line="false"
          :domain-line="false"
        />
      </VisXYContainer>
    </CardContent>
  </Card>
</template>
