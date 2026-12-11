<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref } from 'vue'

import type * as ModelTypes from '@/services/api/model/types'
import type * as Types from '@/services/api/usage/types'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Column, CustomTable } from '@/custom_components'
import { formatDateTime, formatNumber, formatQuota, formatSeconds } from '@/lib/format'
import * as ModelApi from '@/services/api/model'
import * as UsageApi from '@/services/api/usage'
import * as UserApi from '@/services/api/user'

const loading = ref(false)
const rows = ref<Types.IUsageLog[]>([])
const total = ref(0)

/** 模型与分组选项，由后端下发 */
const modelOptions = ref<ModelTypes.ModelListResponse>([])
const groupOptions = ref<string[]>([])

/** 日期输入框的值，空串表示不限 */
function toDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 默认查最近 7 天 */
const today = new Date()
const weekAgo = new Date(today)
weekAgo.setDate(weekAgo.getDate() - 6)

/** 搜索条件 */
const searchForm = ref({
  token_name: '',
  model_name: 'all',
  group: 'all',
  dateStart: toDateInput(weekAgo),
  dateEnd: toDateInput(today),
  page: 1,
  pageSize: 10,
})

const pageSizeValue = computed<string>({
  get: () => String(searchForm.value.pageSize),
  set: (val) => {
    searchForm.value.pageSize = Number(val)
    searchForm.value.page = 1
    onSearch()
  },
})

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / searchForm.value.pageSize)))

/** 页码序列，超过 7 页时用省略号收拢 */
const pageNumbers = computed<(number | 'ellipsis')[]>(() => {
  const last = totalPages.value
  const current = searchForm.value.page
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

/** 日期串转 Unix 秒；空串返回 0 表示不限，offset 用于把截止日推到当天末尾 */
function dateToUnix(value: string, offsetSeconds: number): number {
  if (!value)
    return 0
  return Math.floor(new Date(`${value}T00:00:00`).getTime() / 1000) + offsetSeconds
}

/** 把页面上的表单转成接口请求体 */
function buildQuery(): Types.SearchUsageRequest {
  return {
    token_name: searchForm.value.token_name,
    model_name: searchForm.value.model_name === 'all' ? '' : searchForm.value.model_name,
    group: searchForm.value.group === 'all' ? '' : searchForm.value.group,
    start_time: dateToUnix(searchForm.value.dateStart, 0),
    end_time: dateToUnix(searchForm.value.dateEnd, 86_399),
    page: searchForm.value.page,
    pageSize: searchForm.value.pageSize,
  }
}

/** 查询列表 */
async function onSearch() {
  loading.value = true
  try {
    const res = await UsageApi.list(buildQuery())
    rows.value = res.list
    total.value = res.count
  }
  finally {
    loading.value = false
  }
}

/** 重置条件并回到第一页 */
function resetSearch() {
  searchForm.value = {
    token_name: '',
    model_name: 'all',
    group: 'all',
    dateStart: toDateInput(weekAgo),
    dateEnd: toDateInput(today),
    page: 1,
    pageSize: searchForm.value.pageSize,
  }
  onSearch()
}

/** 提交查询，回到第一页 */
function submitSearch() {
  searchForm.value.page = 1
  onSearch()
}

/** 翻页 */
function changePage(next: number | 'ellipsis') {
  if (typeof next !== 'number')
    return
  if (next < 1 || next > totalPages.value || next === searchForm.value.page)
    return
  searchForm.value.page = next
  onSearch()
}

/** 拉取模型与分组选项，与列表互不影响 */
async function loadOptions() {
  // 两个选项互不依赖，用 allSettled 避免一个失败拖垮另一个
  const [modelsResult, groupsResult] = await Promise.allSettled([
    ModelApi.list(),
    UserApi.groups(),
  ])
  if (modelsResult.status === 'fulfilled')
    modelOptions.value = modelsResult.value
  if (groupsResult.status === 'fulfilled')
    groupOptions.value = groupsResult.value
}

onMounted(() => {
  loadOptions()
  onSearch()
})
</script>

<template>
  <!-- 满高布局：视口减去顶栏 3.5rem 与内容区内边距 2rem，页面本身不滚动 -->
  <div class="flex flex-col h-[calc(100svh-5.5rem)] gap-2">
    <!-- 搜索区 -->
    <Card class="p-4 shadow-none shrink-0 gap-0">
      <div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div class="grid gap-1">
          <Label for="usage-token" class="text-xs text-muted-foreground">
            API 密钥
          </Label>
          <Input
            id="usage-token"
            v-model="searchForm.token_name"
            placeholder="请输入令牌名称"
            class="h-8"
            @keyup.enter="submitSearch"
          />
        </div>
        <div class="grid gap-1">
          <Label for="usage-model" class="text-xs text-muted-foreground">
            模型
          </Label>
          <Select v-model="searchForm.model_name">
            <SelectTrigger id="usage-model" class="w-full h-8">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                全部
              </SelectItem>
              <SelectItem v-for="item in modelOptions" :key="item" :value="item">
                {{ item }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="grid gap-1">
          <Label for="usage-group" class="text-xs text-muted-foreground">
            分组
          </Label>
          <Select v-model="searchForm.group">
            <SelectTrigger id="usage-group" class="w-full h-8">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                全部
              </SelectItem>
              <SelectItem v-for="item in groupOptions" :key="item" :value="item">
                {{ item }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="grid gap-1">
          <Label for="usage-start" class="text-xs text-muted-foreground">
            开始日期
          </Label>
          <Input id="usage-start" v-model="searchForm.dateStart" type="date" class="h-8" />
        </div>
        <div class="grid gap-1">
          <Label for="usage-end" class="text-xs text-muted-foreground">
            结束日期
          </Label>
          <Input id="usage-end" v-model="searchForm.dateEnd" type="date" class="h-8" />
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 mt-3">
        <Button variant="outline" size="sm" class="h-7 px-2 text-xs" @click="resetSearch">
          <Icon icon="lucide:rotate-ccw" class="size-3.5" />
          重置
        </Button>
        <Button size="sm" class="h-7 px-2 text-xs" @click="submitSearch">
          <Icon icon="lucide:search" class="size-3.5" />
          查询
        </Button>
      </div>
    </Card>

    <!-- 列表区：标题与表格，占满剩余高度 -->
    <Card class="flex flex-col flex-1 min-h-0 overflow-hidden shadow-none gap-0 py-0">
      <div class="flex items-center justify-between h-12 px-4 shrink-0">
        <span class="text-sm font-medium">使用记录</span>
      </div>

      <div class="flex flex-col flex-1 min-h-0 px-4 pb-0">
        <CustomTable
          height="100%"
          :data="rows"
          row-key="id"
          :loading="loading"
          empty-text="没有符合条件的使用记录"
        >
          <Column
            label="时间"
            width="150"
            :formatter="row => formatDateTime(row.created_at)"
          />
          <Column prop="token_name" label="令牌" min-width="130" show-overflow-tooltip />
          <Column prop="model_name" label="模型" min-width="140" show-overflow-tooltip />
          <Column prop="group" label="分组" width="100" />
          <Column
            prop="prompt_tokens"
            label="输入"
            width="100"
            align="right"
            :formatter="row => formatNumber(row.prompt_tokens)"
          />
          <Column
            prop="completion_tokens"
            label="输出"
            width="100"
            align="right"
            :formatter="row => formatNumber(row.completion_tokens)"
          />
          <Column
            prop="quota"
            label="消费"
            width="110"
            align="right"
            :formatter="row => formatQuota(row.quota)"
          />
          <Column
            prop="use_time"
            label="耗时"
            width="90"
            align="right"
            :formatter="row => formatSeconds(row.use_time)"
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
            :disabled="searchForm.page <= 1"
            @click="changePage(searchForm.page - 1)"
          >
            <Icon icon="lucide:chevron-left" class="size-3.5" />
          </Button>

          <template v-for="(item, index) in pageNumbers" :key="`${item}-${index}`">
            <span v-if="item === 'ellipsis'" class="px-1 text-xs text-muted-foreground">…</span>
            <Button
              v-else
              :variant="item === searchForm.page ? 'default' : 'ghost'"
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
            :disabled="searchForm.page >= totalPages"
            @click="changePage(searchForm.page + 1)"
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
