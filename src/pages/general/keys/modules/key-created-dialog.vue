<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

/**
 * 新建密钥成功后的明文展示窗。
 * 后端只存指纹，明文仅在这里返回一次，关掉就再也看不到。
 * 交互参考 new-api：突出警示、提供一键复制。
 */
const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean
  /** 密钥明文 */
  apiKey: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

const copied = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: (value) => {
    if (!value)
      copied.value = false
    emit('update:modelValue', value)
  },
})

async function copyKey() {
  try {
    await navigator.clipboard.writeText(props.apiKey)
    copied.value = true
    toast.success('已复制到剪贴板')
  }
  catch {
    toast.error('复制失败，请手动选择文本')
  }
}
</script>

<template>
  <Dialog v-model:open="visible">
    <DialogContent class="sm:max-w-[520px]">
      <DialogHeader>
        <DialogTitle>密钥已创建</DialogTitle>
        <DialogDescription>
          请立即保存，关闭后将无法再次查看。
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-3">
        <div class="flex items-start gap-2 p-3 text-xs rounded-lg border border-destructive/30 bg-destructive/5 text-destructive">
          <Icon icon="lucide:triangle-alert" class="mt-0.5 size-4 shrink-0" />
          <span>系统只保存密钥的指纹，明文不会再显示。丢失后只能重新创建。</span>
        </div>

        <div class="flex items-center gap-2">
          <code class="flex-1 px-3 overflow-x-auto text-xs leading-9 border rounded-md select-all whitespace-nowrap bg-muted">
            {{ apiKey }}
          </code>
          <Button variant="outline" class="shrink-0" @click="copyKey">
            <Icon :icon="copied ? 'lucide:check' : 'lucide:copy'" class="size-4" />
            {{ copied ? '已复制' : '复制' }}
          </Button>
        </div>
      </div>

      <DialogFooter>
        <Button @click="visible = false">
          我已保存
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
