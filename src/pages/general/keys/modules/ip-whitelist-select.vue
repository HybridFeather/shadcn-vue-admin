<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { isValidIpOrCidr } from '../validators/ip.validator'

/**
 * IP 白名单选择器。
 * 外观与同页的多选下拉保持一致：左侧展示已选地址，右侧是「添加」按钮。
 * 由于地址没有预置选项，通过子对话框输入并校验后才加入列表。
 */
const props = defineProps<{
  /** 已加入白名单的地址 */
  modelValue: string[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
}>()

const dialogOpen = ref(false)
const draft = ref('')
const errorMessage = ref('')

/** 打开添加对话框并清空上次输入 */
function openDialog() {
  draft.value = ''
  errorMessage.value = ''
  dialogOpen.value = true
}

/** 校验并加入白名单 */
function confirmAdd() {
  const value = draft.value.trim()

  if (!value) {
    errorMessage.value = '请输入 IP 或网段'
    return
  }
  if (!isValidIpOrCidr(value)) {
    errorMessage.value = '格式不合法，请输入如 10.0.0.1 或 192.168.0.0/24'
    return
  }
  if (props.modelValue.includes(value)) {
    errorMessage.value = '该地址已在白名单中'
    return
  }

  emit('update:modelValue', [...props.modelValue, value])
  dialogOpen.value = false
}

/** 从白名单移除 */
function removeIp(value: string) {
  emit('update:modelValue', props.modelValue.filter(item => item !== value))
}
</script>

<template>
  <div class="flex items-center gap-2">
    <!-- 已选地址容器：与输入框同高，占满剩余宽度 -->
    <div class="flex flex-wrap flex-1 items-center min-h-9 min-w-0 gap-1 rounded-md border border-input bg-transparent px-2 py-1.5">
      <Badge
        v-for="ip in modelValue"
        :key="ip"
        variant="secondary"
        class="gap-1 pr-1"
      >
        {{ ip }}
        <button
          type="button"
          class="transition-colors rounded-sm cursor-pointer hover:text-destructive"
          :aria-label="`移除 ${ip}`"
          @click="removeIp(ip)"
        >
          <Icon icon="lucide:x" class="size-3" />
        </button>
      </Badge>
      <span v-if="modelValue.length === 0" class="text-sm text-muted-foreground">
        不限制来源
      </span>
    </div>

    <Button type="button" variant="outline" class="shrink-0" @click="openDialog">
      <Icon icon="lucide:plus" class="size-3.5" />
      添加
    </Button>
  </div>

  <!-- 添加地址的子对话框 -->
  <Dialog v-model:open="dialogOpen">
    <DialogContent class="sm:max-w-[420px]">
      <DialogHeader>
        <DialogTitle>添加白名单地址</DialogTitle>
        <DialogDescription>
          支持单个 IP 与 CIDR 网段，例如 10.0.0.1 或 192.168.0.0/24。
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-2">
        <Label for="whitelist-ip">IP 或网段</Label>
        <Input
          id="whitelist-ip"
          v-model="draft"
          placeholder="例如 203.0.113.7 或 10.0.0.0/8"
          @keyup.enter="confirmAdd"
        />
        <span v-if="errorMessage" class="text-xs text-destructive">{{ errorMessage }}</span>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="dialogOpen = false">
          取消
        </Button>
        <Button @click="confirmAdd">
          确定
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
