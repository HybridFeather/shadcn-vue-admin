<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref, shallowRef } from 'vue'
import { toast } from 'vue-sonner'

import type * as Types from '@/services/api/keys/types'
import type { UrlsResponse } from '@/services/api/keys/types'

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Column, CustomTable } from '@/custom_components'
import { formatDateTime, formatQuota } from '@/lib/format'
import * as Api from '@/services/api/keys'
import * as UserApi from '@/services/api/user'

import ApiAddressPopover from './modules/api-address-popover.vue'
import KeyDialog from './modules/key_dialog.vue'
import KeyCreatedDialog from './modules/key-created-dialog.vue'

/** 后端用 -1 表示永不过期 */
const PERMANENT_EXPIRED_TIME = -1

/** 搜索区次级条件是否展开，默认收起 */
const expanded = shallowRef(false)

const loading = ref(false)
const rows = ref<Types.IKey[]>([])
const total = ref(0)
const dialogVisible = shallowRef(false)
/** 弹窗模式：编辑或新建 */
const isModify = ref(false)
/** 编辑中的密钥主键 */
const editingId = ref<number | null>(null)

/** 新建成功后待展示的明文 */
const createdKey = ref('')
const createdVisible = shallowRef(false)

/** 待确认删除的密钥 */
const pendingDelete = ref<Types.IKey | null>(null)
/** 待确认切换状态的密钥 */
const pendingToggle = ref<Types.IKey | null>(null)

/** 可按用户可用分组来筛选，分组选项由后端下发 */
const groupOptions = ref<string[]>([])
/** 调用网关所需的地址，页面进入时拉取一次 */
const urls = ref<UrlsResponse | null>(null)
/** 站点配置类数据的加载状态，与列表互不影响 */
const configLoading = ref(true)

/** 搜索条件 */
const searchForm = ref<Types.SearchKeyRequest>({
  name: '',
  status: null,
  group: '',
  quota_state: 'all',
  page: 1,
  pageSize: 10,
})

/* 下拉统一用字符串承载，避免 Select 的空值与数字 0 混淆 */

const statusValue = computed<string>({
  get: () => (searchForm.value.status === null ? 'all' : String(searchForm.value.status)),
  set: (val) => {
    searchForm.value.status = val === 'all' ? null : Number(val) as Types.TokenStatus
  },
})

const groupValue = computed<string>({
  get: () => searchForm.value.group || 'all',
  set: (val) => {
    searchForm.value.group = val === 'all' ? '' : val
  },
})

const quotaStateValue = computed<string>({
  get: () => searchForm.value.quota_state,
  set: (val) => {
    searchForm.value.quota_state = val as Types.QuotaState
  },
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

/** 查询列表 */
async function onSearch() {
  loading.value = true
  try {
    const res = await Api.list(searchForm.value)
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
    name: '',
    status: null,
    group: '',
    quota_state: 'all',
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

/** 切换启用状态（二次确认后执行） */
async function confirmToggle() {
  const row = pendingToggle.value
  if (!row)
    return
  pendingToggle.value = null

  const target: Types.TokenStatus = row.status === 1 ? 2 : 1
  await Api.status({ id: row.id, status: target })
  toast.success(target === 2 ? `已禁用「${row.name}」` : `已启用「${row.name}」`)
  onSearch()
}

/** 删除（二次确认后执行） */
async function confirmDelete() {
  const row = pendingDelete.value
  if (!row)
    return
  pendingDelete.value = null
  await Api.del({ id: row.id })
  toast.success(`已删除「${row.name}」`)
  // 删掉当前页最后一条时回退一页，避免停在空页
  if (rows.value.length === 1 && searchForm.value.page > 1)
    searchForm.value.page -= 1
  onSearch()
}

function handleAdd() {
  isModify.value = false
  editingId.value = null
  dialogVisible.value = true
}

/** 打开编辑弹窗，详情由弹窗自己按主键拉取 */
function handleEdit(row: Types.IKey) {
  isModify.value = true
  editingId.value = row.id
  dialogVisible.value = true
}

/** 新建成功：立刻弹出明文保存提示 */
function handleCreated(apiKey: string) {
  createdKey.value = apiKey
  createdVisible.value = true
}

/** 拉取分组选项与网关地址，两者与列表互不影响，失败也不阻塞列表 */
async function loadConfig() {
  configLoading.value = true
  try {
    // 用 allSettled 而不是 all：分组和网关地址互不依赖，
    // 一个失败不该把另一个的结果一起丢掉（下拉会整片空白）
    const [groupsResult, urlsResult] = await Promise.allSettled([
      UserApi.groups(),
      Api.urls(),
    ])
    if (groupsResult.status === 'fulfilled')
      groupOptions.value = groupsResult.value
    if (urlsResult.status === 'fulfilled')
      urls.value = urlsResult.value
  }
  finally {
    configLoading.value = false
  }
}

onMounted(() => {
  loadConfig()
  onSearch()
})
</script>

<template>
  <!-- 满高布局：视口减去顶栏 3.5rem 与内容区内边距 2rem，页面本身不滚动 -->
  <div class="flex flex-col h-[calc(100svh-5.5rem)] gap-2">
    <!-- 搜索区：主条件常驻一行，次要条件下沉 -->
    <Card class="p-4 shadow-none shrink-0 gap-0">
      <div class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="grid gap-1">
          <Label for="key-name" class="text-xs text-muted-foreground">
            密钥名称
          </Label>
          <Input
            id="key-name"
            v-model="searchForm.name"
            placeholder="请输入密钥名称"
            class="h-8"
            @keyup.enter="submitSearch"
          />
        </div>
        <div class="grid gap-1">
          <Label for="key-status" class="text-xs text-muted-foreground">
            状态
          </Label>
          <Select v-model="statusValue">
            <SelectTrigger id="key-status" class="w-full h-8">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                全部
              </SelectItem>
              <SelectItem value="1">
                启用
              </SelectItem>
              <SelectItem value="2">
                禁用
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="grid gap-1">
          <Label for="key-group" class="text-xs text-muted-foreground">
            分组
          </Label>
          <Select v-model="groupValue">
            <SelectTrigger id="key-group" class="w-full h-8">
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
      </div>

      <!-- 次级条件：默认收起 -->
      <div v-show="expanded" class="grid gap-x-4 gap-y-3 mt-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="grid gap-1">
          <Label for="key-quota-state" class="text-xs text-muted-foreground">
            额度状态
          </Label>
          <Select v-model="quotaStateValue">
            <SelectTrigger id="key-quota-state" class="w-full h-8">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                全部
              </SelectItem>
              <SelectItem value="exhausted">
                已耗尽
              </SelectItem>
              <SelectItem value="available">
                未耗尽
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="flex items-center justify-end gap-2 mt-3">
        <Button variant="ghost" size="sm" class="h-7 px-2 text-xs text-muted-foreground" @click="expanded = !expanded">
          <Icon :icon="expanded ? 'lucide:chevron-up' : 'lucide:chevron-down'" class="size-3.5" />
          {{ expanded ? '收起' : '展开' }}
        </Button>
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

    <!-- 列表区：标题与按钮同一行，表头固定、表体滚动 -->
    <Card class="flex flex-col flex-1 min-h-0 overflow-hidden shadow-none gap-0 py-0">
      <div class="flex items-center justify-between h-12 px-4 shrink-0">
        <span class="text-sm font-medium">密钥列表</span>
        <div class="flex items-center gap-2">
          <ApiAddressPopover :urls="urls" :loading="configLoading" />
          <Button size="sm" class="h-8" @click="handleAdd">
            <Icon icon="lucide:key-round" class="size-4" />
            新建密钥
          </Button>
        </div>
      </div>

      <div class="flex flex-col flex-1 min-h-0 px-4 pb-0">
        <CustomTable
          height="100%"
          :data="rows"
          row-key="id"
          :loading="loading"
          empty-text="没有符合条件的密钥"
        >
          <Column prop="name" label="名称" min-width="150" />
          <Column label="密钥" min-width="130">
            <template #default="{ row }">
              <span class="font-mono text-xs text-muted-foreground">sk-…{{ row.hint }}</span>
            </template>
          </Column>
          <Column label="状态" width="90" align="center">
            <template #default="{ row }">
              <Badge :variant="row.status === 1 ? 'secondary' : 'outline'">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </Badge>
            </template>
          </Column>
          <Column label="剩余额度" width="120" align="right">
            <template #default="{ row }">
              {{ row.unlimited_quota ? '/' : formatQuota(row.remain_quota) }}
            </template>
          </Column>
          <Column
            prop="used_quota"
            label="已用额度"
            width="120"
            align="right"
            :formatter="row => formatQuota(row.used_quota)"
          />
          <Column prop="group" label="分组" width="100" />
          <Column
            label="过期时间"
            width="150"
            :formatter="row => (row.expired_time === PERMANENT_EXPIRED_TIME ? '/' : formatDateTime(row.expired_time))"
          />
          <Column
            label="最后使用"
            width="150"
            :formatter="row => (row.accessed_time ? formatDateTime(row.accessed_time) : '/')"
          />
          <Column label="操作" width="250" align="center" fixed="right">
            <template #default="{ row }">
              <div class="flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 px-2 text-xs"
                  @click="handleEdit(row as Types.IKey)"
                >
                  <Icon icon="lucide:pencil" class="size-3.5" />
                  编辑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  class="h-7 px-2 text-xs"
                  @click="pendingToggle = row as Types.IKey"
                >
                  <Icon
                    :icon="(row as Types.IKey).status === 1 ? 'lucide:power-off' : 'lucide:power'"
                    class="size-3.5"
                  />
                  {{ (row as Types.IKey).status === 1 ? '禁用' : '启用' }}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  class="h-7 px-2 text-xs"
                  @click="pendingDelete = row as Types.IKey"
                >
                  <Icon icon="lucide:trash-2" class="size-3.5" />
                  删除
                </Button>
              </div>
            </template>
          </Column>
        </CustomTable>
      </div>

      <!-- 分页：左侧统计、中间页码，三者垂直居中 -->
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

    <KeyDialog
      v-model="dialogVisible"
      :is-modify="isModify"
      :business-key="editingId ?? undefined"
      :group-options="groupOptions"
      @success="onSearch"
      @created="handleCreated"
    />

    <!-- 新建成功后展示一次性明文 -->
    <KeyCreatedDialog v-model="createdVisible" :api-key="createdKey" />

    <!-- 启用 / 禁用二次确认 -->
    <AlertDialog :open="pendingToggle !== null" @update:open="(open) => { if (!open) pendingToggle = null }">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ pendingToggle?.status === 1 ? '禁用密钥' : '启用密钥' }}</AlertDialogTitle>
          <AlertDialogDescription>
            <template v-if="pendingToggle?.status === 1">
              确定要禁用「{{ pendingToggle?.name }}」吗？禁用后使用该密钥的调用会立即失败。
            </template>
            <template v-else>
              确定要启用「{{ pendingToggle?.name }}」吗？启用后该密钥可以立即用于调用。
            </template>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction @click="confirmToggle">
            确定
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <!-- 删除二次确认 -->
    <AlertDialog :open="pendingDelete !== null" @update:open="(open) => { if (!open) pendingDelete = null }">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>删除密钥</AlertDialogTitle>
          <AlertDialogDescription>
            确定要删除「{{ pendingDelete?.name }}」吗？删除后使用该密钥的调用会立即失败，且无法恢复。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction @click="confirmDelete">
            删除
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
