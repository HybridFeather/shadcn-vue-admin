<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed } from 'vue'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * 多选下拉，用于「模型限制」这类从固定选项里挑多个的场景。
 * 选中项为空即表示不限制。
 */
const props = defineProps<{
  /** 已选中的值 */
  modelValue: string[]
  /** 可选值 */
  options: string[]
  /** 未选中时的占位文案 */
  placeholder?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
}>()

const summary = computed(() => {
  if (props.modelValue.length === 0)
    return props.placeholder ?? '不限制'
  if (props.modelValue.length <= 2)
    return props.modelValue.join('、')
  return `已选 ${props.modelValue.length} 项`
})

function toggle(option: string) {
  const next = props.modelValue.includes(option)
    ? props.modelValue.filter(item => item !== option)
    : [...props.modelValue, option]
  emit('update:modelValue', next)
}
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" class="justify-between w-full font-normal">
        <span class="truncate">{{ summary }}</span>
        <Icon icon="lucide:chevrons-up-down" class="opacity-60 size-4 shrink-0" />
      </Button>
    </PopoverTrigger>

    <PopoverContent align="start" class="p-1 w-[320px]">
      <div class="overflow-auto max-h-64">
        <button
          v-for="option in options"
          :key="option"
          type="button"
          class="flex items-center w-full gap-2 px-2 py-1.5 text-sm rounded cursor-pointer hover:bg-muted"
          @click="toggle(option)"
        >
          <Checkbox
            :model-value="modelValue.includes(option)"
            class="pointer-events-none"
            tabindex="-1"
          />
          <span class="truncate">{{ option }}</span>
        </button>
      </div>
    </PopoverContent>
  </Popover>
</template>
