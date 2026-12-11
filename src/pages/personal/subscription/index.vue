<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref } from 'vue'

import type * as Types from '@/services/api/subscription/types'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Column, CustomTable } from '@/custom_components'
import { formatDateTime, formatQuota } from '@/lib/format'
import * as Api from '@/services/api/subscription'

/** 状态文案与徽章样式 */
const STATUS_MAP: Record<Types.SubscriptionStatus, { label: string, variant: 'secondary' | 'outline' }> = {
  active: { label: '生效中', variant: 'secondary' },
  expired: { label: '已过期', variant: 'outline' },
  cancelled: { label: '已取消', variant: 'outline' },
}

/** 来源文案 */
const SOURCE_MAP: Record<Types.SubscriptionSource, string> = {
  order: '支付下单',
  admin: '管理员绑定',
  balance: '余额购买',
}

const loading = ref(false)
const rows = ref<Types.ISubscription[]>([])
const total = ref(0)

const pagination = ref({ page: 1, pageSize: 10 })

const pageSizeValue = computed<string>({
  get: () => String(pagination.value.pageSize),
  set: (val) => {
    pagination.value.pageSize = Number(val)
    pagination.value.page = 1
    onSearch()
  },
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pagination.value.pageSize)))

/** 页码序列，超过 7 页时用省略号收拢 */
const pageNumbers = computed<(number | 'ellipsis')[]>(() => {
  const last = totalPages.value
  const current = pagination.value.page
  if (last <= 7) {
    return Array.from({ length: last }, (_, index) => index + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]
  if (current > 3)
    pages.push('ellipsis')

  const start = Math.max(2, current - 1)
  const end = Math.min(last - 1, current + 1)
  for (let i = start; i <= end; i++)
    pages.push(i)

  if (current < last - 2)
    pages.push('ellipsis')
  pages.push(last)
  return pages
})

/** 查询列表 */
async function onSearch() {
  loading.value = true
  try {
    const res = await Api.list(pagination.value)
    rows.value = res.list
    total.value = res.count
  }
  finally {
    loading.value = false
  }
}

/** 翻页 */
function changePage(next: number | 'ellipsis') {
  if (typeof next !== 'number')
    return
  if (next < 1 || next > totalPages.value || next === pagination.value.page)
    return
  pagination.value.page = next
  onSearch()
}

onMounted(() => {
  onSearch()
})
</script>

<template>
  <!-- 满高布局：视口减去顶栏 3.5rem 与内容区内边距 2rem -->
  <div class="flex flex-col h-[calc(100svh-5.5rem)] gap-2">
    <Card class="flex flex-col flex-1 min-h-0 overflow-hidden shadow-none gap-0 py-0">
      <div class="flex items-center justify-between h-12 px-4 shrink-0">
        <span class="text-sm font-medium">我的订阅</span>
      </div>

      <div class="flex flex-col flex-1 min-h-0 px-4 pb-0">
        <CustomTable
          height="100%"
          :data="rows"
          row-key="id"
          :loading="loading"
          empty-text="暂无订阅记录"
        >
          <Column prop="plan_title" label="套餐" min-width="160" show-overflow-tooltip />
          <Column label="状态" width="100" align="center">
            <template #default="{ row }">
              <Badge :variant="STATUS_MAP[(row as Types.ISubscription).status].variant">
                {{ STATUS_MAP[(row as Types.ISubscription).status].label }}
              </Badge>
            </template>
          </Column>
          <Column
            prop="amount_used"
            label="已用额度"
            width="130"
            align="right"
            :formatter="row => formatQuota(row.amount_used)"
          />
          <Column
            label="总额度"
            width="130"
            align="right"
            :formatter="row => (row.amount_total === 0 ? '/' : formatQuota(row.amount_total))"
          />
          <Column
            label="生效时间"
            width="150"
            :formatter="row => (row.start_time ? formatDateTime(row.start_time) : '/')"
          />
          <Column
            label="到期时间"
            width="150"
            :formatter="row => (row.end_time ? formatDateTime(row.end_time) : '/')"
          />
          <Column label="来源" width="110">
            <template #default="{ row }">
              {{ SOURCE_MAP[(row as Types.ISubscription).source] }}
            </template>
          </Column>
          <Column
            label="创建时间"
            width="150"
            :formatter="row => (row.created_at ? formatDateTime(row.created_at) : '/')"
          />
        </CustomTable>
      </div>

      <!-- 分页：左侧统计、中间页码 -->
      <div class="grid grid-cols-3 items-center h-12 px-4 shrink-0 border-t">
        <div class="flex items-center gap-2 text-xs text-muted-foreground">
          <span>共 {{ total }} 条</span>
          <Select v-model="pageSizeValue">
            <SelectTrigger class="h-7 w-[92px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">
                10 条/页
              </SelectItem>
              <SelectItem value="20">
                20 条/页
              </SelectItem>
              <SelectItem value="50">
                50 条/页
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="flex items-center justify-center gap-1">
          <Button
            variant="outline"
            size="sm"
            class="h-7 px-2 text-xs"
            :disabled="pagination.page <= 1"
            @click="changePage(pagination.page - 1)"
          >
            <Icon icon="lucide:chevron-left" class="size-3.5" />
          </Button>

          <template v-for="(item, index) in pageNumbers" :key="`${item}-${index}`">
            <span v-if="item === 'ellipsis'" class="px-1 text-xs text-muted-foreground">…</span>
            <Button
              v-else
              :variant="item === pagination.page ? 'default' : 'ghost'"
              size="sm"
              class="h-7 min-w-7 px-2 text-xs tabular-nums"
              @click="changePage(item)"
            >
              {{ item }}
            </Button>
          </template>

          <Button
            variant="outline"
            size="sm"
            class="h-7 px-2 text-xs"
            :disabled="pagination.page >= totalPages"
            @click="changePage(pagination.page + 1)"
          >
            <Icon icon="lucide:chevron-right" class="size-3.5" />
          </Button>
        </div>

        <div />
      </div>
    </Card>
  </div>
</template>

<route lang="yaml">
meta:
</route>
