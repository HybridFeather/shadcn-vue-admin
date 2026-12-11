<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import type * as Types from '@/services/api/dashboard/types'

import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'
import { formatNumber, formatQuota, formatSeconds, formatSuccessRate, formatTokens } from '@/lib/format'
import * as Api from '@/services/api/dashboard'

import ModelUsageChart from './modules/model-usage-chart.vue'
import RecentRequests from './modules/recent-requests.vue'
import StatCard from './modules/stat-card.vue'
import UsageTrendChart from './modules/usage-trend-chart.vue'

const data = ref<Types.IOverviewResponse | null>(null)
const loading = ref(true)

const summary = computed(() => data.value?.summary)
const trendPoints = computed(() => data.value?.trend ?? [])
const modelUsages = computed(() => data.value?.models ?? [])
const recentRequests = computed(() => data.value?.recent ?? [])

const balanceText = computed(() => summary.value ? formatQuota(summary.value.balance_quota) : '—')
const todayQuotaText = computed(() => summary.value ? formatQuota(summary.value.today_quota) : '—')
const todayRequestsText = computed(() => summary.value ? formatNumber(summary.value.today_requests) : '—')
const todayTokensText = computed(() => summary.value ? formatTokens(summary.value.today_tokens) : '—')
const totalQuotaText = computed(() => summary.value ? formatQuota(summary.value.total_quota) : '—')
const totalTokensText = computed(() => summary.value ? formatTokens(summary.value.total_tokens) : '—')
const successRateText = computed(() =>
  summary.value
    ? formatSuccessRate(summary.value.today_success_requests, summary.value.today_failed_requests)
    : '—',
)
const avgSecondsText = computed(() => summary.value ? formatSeconds(summary.value.today_avg_seconds) : '—')

const failedHint = computed(() =>
  summary.value && summary.value.today_failed_requests > 0
    ? `今日 ${summary.value.today_failed_requests} 次失败`
    : undefined,
)

/** 一次取回整页数据；统计窗口与条数由后端固定 */
async function load() {
  loading.value = true
  try {
    data.value = await Api.overview()
  }
  finally {
    loading.value = false
  }
}

onMounted(() => {
  load()
})
</script>

<template>
  <BasicPage title="概览" description="账户余额与用量概览">
    <template #actions>
      <Button variant="outline" size="sm" @click="load">
        刷新
      </Button>
    </template>

    <div class="grid gap-4">
      <!-- 指标卡：上限 4 列，两行 -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="余额"
          :value="balanceText"
          hint="剩余可用额度"
          icon="circle-dollar-sign"
          highlight
          :loading="loading"
        />
        <StatCard
          title="今日消费"
          :value="todayQuotaText"
          hint="按自然日统计"
          icon="trending-up"
          :loading="loading"
        />
        <StatCard
          title="今日请求"
          :value="todayRequestsText"
          hint="含成功与失败"
          icon="send"
          :loading="loading"
        />
        <StatCard
          title="今日 Token"
          :value="todayTokensText"
          hint="输入与输出合计"
          icon="cpu"
          :loading="loading"
        />
        <StatCard
          title="累计消费"
          :value="totalQuotaText"
          hint="开户至今"
          icon="database"
          :loading="loading"
        />
        <StatCard
          title="累计 Token"
          :value="totalTokensText"
          hint="开户至今"
          icon="gauge"
          :loading="loading"
        />
        <StatCard
          title="成功率"
          :value="successRateText"
          :hint="failedHint"
          icon="circle-check"
          :loading="loading"
        />
        <StatCard
          title="平均耗时"
          :value="avgSecondsText"
          hint="今日均值"
          icon="timer"
          :loading="loading"
        />
      </div>

      <!-- 图表：趋势占 2/3，占比占 1/3 -->
      <div class="grid gap-4 lg:grid-cols-3">
        <UsageTrendChart
          class="lg:col-span-2"
          :points="trendPoints"
          :loading="loading"
        />
        <ModelUsageChart :models="modelUsages" :loading="loading" />
      </div>

      <RecentRequests :rows="recentRequests" :loading="loading" />
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
</route>
