<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref } from 'vue'

import type * as Types from '@/services/api/user/types'

import { BasicPage } from '@/components/global-layout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatQuota } from '@/lib/format'
import * as UserApi from '@/services/api/user'

const loading = ref(true)
const wallet = ref<Types.WalletResponse | null>(null)

const balanceText = computed(() => wallet.value ? formatQuota(wallet.value.balance_quota) : '—')
const usedText = computed(() => wallet.value ? formatQuota(wallet.value.used_quota) : '—')

/** 拉取余额与累计用量 */
async function load() {
  loading.value = true
  try {
    wallet.value = await UserApi.wallet()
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
  <BasicPage title="钱包" description="账户余额与累计用量">
    <div class="grid gap-4">
      <!-- 两个指标 -->
      <div class="grid gap-4 sm:grid-cols-2">
        <Card class="p-4 shadow-none gap-0">
          <div class="flex items-start justify-between">
            <div class="grid gap-1">
              <span class="text-xs text-muted-foreground">余额</span>
              <span class="text-2xl font-semibold tabular-nums">{{ balanceText }}</span>
            </div>
            <Icon icon="lucide:coins" class="size-4 text-muted-foreground" />
          </div>
          <span class="mt-2 text-xs text-muted-foreground">当前可用于调用模型的额度</span>
        </Card>

        <Card class="p-4 shadow-none gap-0">
          <div class="flex items-start justify-between">
            <div class="grid gap-1">
              <span class="text-xs text-muted-foreground">总用量</span>
              <span class="text-2xl font-semibold tabular-nums">{{ usedText }}</span>
            </div>
            <Icon icon="lucide:chart-column" class="size-4 text-muted-foreground" />
          </div>
          <span class="mt-2 text-xs text-muted-foreground">开户至今累计消耗的额度</span>
        </Card>
      </div>

      <!-- 充值：功能未开通，整块禁用 -->
      <Card
        class="p-4 shadow-none gap-0 opacity-60"
        aria-disabled="true"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="grid gap-1">
            <div class="flex items-center gap-2">
              <Icon icon="lucide:credit-card" class="size-4 text-muted-foreground" />
              <span class="text-sm font-medium">充值</span>
            </div>
            <span class="text-xs text-muted-foreground">当前并未开通充值功能</span>
          </div>
          <Button disabled class="shrink-0">
            立即充值
          </Button>
        </div>
      </Card>
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
</route>
