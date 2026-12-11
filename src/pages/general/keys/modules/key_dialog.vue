<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import type * as Types from '@/services/api/keys/types'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDateTime } from '@/lib/format'
import * as Api from '@/services/api/keys'
import * as ModelApi from '@/services/api/model'

import IpWhitelistSelect from './ip-whitelist-select.vue'
import ModelMultiSelect from './model-multi-select.vue'

const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean
  /** true 表示编辑已有密钥，false 表示新建 */
  isModify?: boolean
  /** 编辑时的密钥主键 */
  businessKey?: number
  /** 可选分组，由页面从 user/groups 拉取后传入 */
  groupOptions?: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
  /** 新建成功后把明文抛给页面，由页面弹保存提示 */
  (e: 'created', apiKey: string): void
}>()

/** 有效期快捷选项 */
type ExpiryMode = '7' | '30' | '90' | 'days' | 'date'

const EXPIRY_OPTIONS: { value: ExpiryMode, label: string }[] = [
  { value: '7', label: '7 天' },
  { value: '30', label: '30 天' },
  { value: '90', label: '90 天' },
  { value: 'days', label: '自定义天数' },
  { value: 'date', label: '自定义日期' },
]

const DAY_SECONDS = 86_400

/** 永不过期的过期时间标记，与后端保持一致 */
const PERMANENT_EXPIRED_TIME = -1

const DEFAULT_FORM = {
  name: '',
  group: 'default',
  model_limits: [] as string[],
  unlimited_quota: true,
  remain_quota: 0,
  permanent: true,
  expiryMode: '30' as ExpiryMode,
  customDays: 30,
  /** datetime-local 的值，形如 2026-12-15T10:30，按本地时区解释 */
  customDate: '',
  allow_ips: [] as string[],
}

const form = reactive({ ...DEFAULT_FORM, model_limits: [] as string[], allow_ips: [] as string[] })

const submitting = ref(false)
/** 编辑模式下拉详情的加载态 */
const loadingDetail = ref(false)
const modelOptions = ref<string[]>([])

const dialogTitle = computed(() => (props.isModify ? '编辑密钥' : '新建密钥'))

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

/** Unix 秒 → datetime-local 需要的本地时间字符串 */
function toDatetimeLocal(unixSeconds: number): string {
  const d = new Date(unixSeconds * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * 计算过期的绝对时刻（Unix 秒），-1 表示永不过期。
 * 全程按本地时区解析用户输入，再落成绝对时刻，避免后端猜测客户端时区。
 */
const expiredTime = computed(() => {
  if (form.permanent)
    return PERMANENT_EXPIRED_TIME

  if (form.expiryMode === 'date') {
    if (!form.customDate)
      return 0
    return Math.floor(new Date(form.customDate).getTime() / 1000)
  }

  const days = form.expiryMode === 'days' ? Number(form.customDays) : Number(form.expiryMode)
  if (!Number.isFinite(days) || days <= 0)
    return 0
  return Math.floor(Date.now() / 1000 + days * DAY_SECONDS)
})

/** 过期时间预览，让用户能确认算出来的绝对时刻 */
const expiryHint = computed(() => {
  if (form.permanent)
    return '该密钥永久有效'
  if (expiredTime.value <= 0)
    return '请填写有效期'
  return `将于 ${formatDateTime(expiredTime.value)} 过期`
})

const keySchema = z
  .object({
    name: z.string().trim().min(1, '请输入密钥名称').max(64, '名称不能超过 64 个字符'),
    unlimited_quota: z.boolean(),
    remain_quota: z.number().min(0, '额度不能为负数'),
    expired_time: z.number(),
    permanent: z.boolean(),
  })
  .refine(data => data.permanent || data.expired_time > 0, {
    message: '请选择或填写有效期',
    path: ['expired_time'],
  })
  .refine(data => data.permanent || data.expired_time > Math.floor(Date.now() / 1000), {
    message: '过期时间必须晚于当前时刻',
    path: ['expired_time'],
  })
  .refine(data => data.unlimited_quota || data.remain_quota > 0, {
    message: '不限额度关闭时，额度上限必须大于 0',
    path: ['remain_quota'],
  })

/** 用详情接口返回的数据填满表单 */
function fillForm(detail: Types.InfoKeyResponse) {
  form.name = detail.name
  form.group = detail.group || 'default'
  form.model_limits = [...detail.model_limits]
  form.allow_ips = [...detail.allow_ips]

  // 已有的绝对过期时刻无法还原成「N 天」，统一落到自定义日期模式
  form.permanent = detail.expired_time === PERMANENT_EXPIRED_TIME
  if (form.permanent) {
    form.expiryMode = '30'
    form.customDate = ''
  }
  else {
    form.expiryMode = 'date'
    form.customDate = toDatetimeLocal(detail.expired_time)
  }
}

// 打开时重置表单、加载模型字典；编辑模式再拉一次详情
watch(() => props.modelValue, async (open) => {
  if (!open)
    return

  Object.assign(form, { ...DEFAULT_FORM, model_limits: [], allow_ips: [] })

  if (modelOptions.value.length === 0)
    modelOptions.value = await ModelApi.list()

  if (props.isModify && props.businessKey) {
    loadingDetail.value = true
    try {
      const res = await Api.info({ id: props.businessKey })
      fillForm(res)
    }
    catch {
      toast.error('密钥详情加载失败')
    }
    finally {
      loadingDetail.value = false
    }
  }
})

/** 提交 */
async function handleSubmit() {
  const parsed = keySchema.safeParse({
    name: form.name,
    unlimited_quota: form.unlimited_quota,
    remain_quota: form.remain_quota,
    expired_time: expiredTime.value,
    permanent: form.permanent,
  })

  if (!parsed.success) {
    toast.error(parsed.error.issues[0]?.message ?? '请检查表单')
    return
  }

  submitting.value = true
  try {
    if (props.isModify && props.businessKey) {
      // 额度与明文不在可改范围内，这里不带 remain_quota / unlimited_quota
      await Api.modify({
        id: props.businessKey,
        name: parsed.data.name,
        expired_time: parsed.data.expired_time,
        group: form.group,
        model_limits: form.model_limits,
        allow_ips: form.allow_ips,
      })
      toast.success(`已保存「${parsed.data.name}」`)
    }
    else {
      const res = await Api.add({
        name: parsed.data.name,
        remain_quota: parsed.data.unlimited_quota ? 0 : parsed.data.remain_quota,
        unlimited_quota: parsed.data.unlimited_quota,
        expired_time: parsed.data.expired_time,
        group: form.group,
        model_limits: form.model_limits,
        allow_ips: form.allow_ips,
      })
      emit('created', res.key)
    }

    emit('success')
    visible.value = false
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="visible">
    <DialogContent class="flex flex-col h-[480px] max-h-[calc(100svh-4rem)] sm:max-w-[600px]">
      <DialogHeader class="shrink-0">
        <DialogTitle>{{ dialogTitle }}</DialogTitle>
        <DialogDescription>
          {{ isModify ? '修改后立即生效，密钥明文不变。' : '密钥创建后只在本次返回明文，请妥善保存。' }}
        </DialogDescription>
      </DialogHeader>

      <!-- 这个容器只负责给加载遮罩定位，不能影响 DialogContent 自身的 fixed 居中 -->
      <div class="relative flex flex-col flex-1 min-h-0">
        <Tabs default-value="basic" class="flex flex-col flex-1 min-h-0 gap-3">
          <TabsList class="grid grid-cols-2 shrink-0">
            <TabsTrigger value="basic">
              基础设置
            </TabsTrigger>
            <TabsTrigger value="advanced">
              高级设置
            </TabsTrigger>
          </TabsList>

          <!-- 基础设置 -->
          <TabsContent value="basic" class="flex-1 min-h-0 pr-1 overflow-y-auto">
            <div class="grid gap-4">
              <div class="grid gap-2">
                <Label for="new-key-name">名称</Label>
                <Input id="new-key-name" v-model="form.name" placeholder="例如：生产环境" />
              </div>

              <div class="grid gap-2">
                <Label for="new-key-group">允许的分组</Label>
                <Select v-model="form.group">
                  <SelectTrigger id="new-key-group" class="w-full">
                    <SelectValue placeholder="default" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="group in (groupOptions && groupOptions.length ? groupOptions : ['default'])"
                      :key="group"
                      :value="group"
                    >
                      {{ group }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div class="grid gap-2">
                <Label>模型限制</Label>
                <ModelMultiSelect v-model="form.model_limits" :options="modelOptions" placeholder="不限制模型" />
                <span class="text-xs text-muted-foreground">留空表示允许调用全部模型</span>
              </div>
            </div>
          </TabsContent>

          <!-- 高级设置 -->
          <TabsContent value="advanced" class="flex-1 min-h-0 pr-1 overflow-y-auto">
            <div class="grid gap-4">
              <!-- 额度只在新建时可设，后端 modify 不接受额度字段 -->
              <div v-if="!isModify" class="grid gap-3 p-3 border rounded-lg">
                <div class="flex items-center justify-between">
                  <div class="grid gap-0.5">
                    <Label for="new-key-unlimited" class="cursor-pointer">不限额度</Label>
                    <span class="text-xs text-muted-foreground">开启后该密钥不受余额限制</span>
                  </div>
                  <Switch id="new-key-unlimited" v-model="form.unlimited_quota" />
                </div>

                <div class="grid gap-1">
                  <Label for="new-key-quota" class="text-xs text-muted-foreground">额度上限</Label>
                  <Input
                    id="new-key-quota"
                    v-model.number="form.remain_quota"
                    type="number"
                    min="0"
                    :disabled="form.unlimited_quota"
                  />
                </div>
              </div>

              <!-- 有效期：开关只控制选项是否可用，选项始终可见 -->
              <div class="grid gap-3 p-3 border rounded-lg">
                <div class="flex items-center justify-between">
                  <div class="grid gap-0.5">
                    <Label for="new-key-permanent" class="cursor-pointer">永不过期</Label>
                    <span class="text-xs text-muted-foreground">关闭后可设置有效期</span>
                  </div>
                  <Switch id="new-key-permanent" v-model="form.permanent" />
                </div>

                <div class="flex flex-wrap gap-1">
                  <Button
                    v-for="option in EXPIRY_OPTIONS"
                    :key="option.value"
                    type="button"
                    size="sm"
                    class="h-7 px-2 text-xs"
                    :variant="form.expiryMode === option.value ? 'default' : 'outline'"
                    :disabled="form.permanent"
                    @click="form.expiryMode = option.value"
                  >
                    {{ option.label }}
                  </Button>
                </div>

                <div v-if="form.expiryMode === 'days'" class="grid gap-1">
                  <Label for="new-key-days" class="text-xs text-muted-foreground">天数</Label>
                  <Input
                    id="new-key-days"
                    v-model.number="form.customDays"
                    type="number"
                    min="1"
                    class="h-8"
                    :disabled="form.permanent"
                  />
                </div>

                <div v-if="form.expiryMode === 'date'" class="grid gap-1">
                  <Label for="new-key-date" class="text-xs text-muted-foreground">日期时间</Label>
                  <Input
                    id="new-key-date"
                    v-model="form.customDate"
                    type="datetime-local"
                    class="h-8"
                    :disabled="form.permanent"
                  />
                </div>

                <span class="text-xs text-muted-foreground">{{ expiryHint }}</span>
              </div>

              <div class="grid gap-2">
                <Label>IP 白名单</Label>
                <IpWhitelistSelect v-model="form.allow_ips" />
                <span class="text-xs text-muted-foreground">留空表示不限制来源</span>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <!-- 编辑模式下等待详情返回，盖住内容区防止误操作 -->
        <div
          v-if="loadingDetail"
          class="absolute inset-0 z-20 grid place-items-center rounded-md bg-background/70"
        >
          <Spinner class="size-6 text-muted-foreground" />
        </div>
      </div>

      <DialogFooter class="shrink-0">
        <Button variant="outline" @click="visible = false">
          取消
        </Button>
        <Button :disabled="submitting || loadingDetail" @click="handleSubmit">
          {{ submitting ? '提交中…' : '确定' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
