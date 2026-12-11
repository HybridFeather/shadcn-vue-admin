<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

import type { UrlsResponse } from '@/services/api/keys/types'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * API 地址速查浮层。
 * 地址由页面进入时统一拉取，这里只负责展示与复制。
 */
const props = defineProps<{
  /** 调用网关所需的地址 */
  urls: UrlsResponse | null
  /** 是否仍在加载 */
  loading?: boolean
}>()

/** 刚复制成功的行，用于短暂显示对勾 */
const copiedValue = ref('')

const rows = computed(() => props.urls?.list ?? [])

async function copy(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    copiedValue.value = value
    window.setTimeout(() => {
      if (copiedValue.value === value)
        copiedValue.value = ''
    }, 1500)
    toast.success(`已复制${label}`)
  }
  catch {
    toast.error('复制失败，请手动选择文本')
  }
}
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" size="sm" class="h-8">
        <Icon icon="lucide:link" class="size-4" />
        API 地址
      </Button>
    </PopoverTrigger>

    <PopoverContent align="end" class="w-[min(92vw,420px)] p-2">
      <div v-if="loading" class="grid gap-2">
        <Skeleton v-for="index in 3" :key="index" class="h-9 w-full" />
      </div>

      <div v-else-if="rows.length === 0" class="px-2 py-3 text-xs text-center text-muted-foreground">
        暂未配置线路
      </div>

      <div v-else class="grid gap-1">
        <div
          v-for="item in rows"
          :key="item.address"
          class="grid grid-cols-[80px_1fr_auto] items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted/50"
        >
          <span class="text-xs text-muted-foreground">{{ item.description }}</span>
          <code class="overflow-hidden text-xs whitespace-nowrap text-ellipsis" :title="item.address">
            {{ item.address }}
          </code>
          <Button
            variant="ghost"
            size="sm"
            class="h-7 px-2 text-xs"
            :aria-label="`复制${item.description}`"
            @click="copy(item.address, item.description)"
          >
            <Icon :icon="copiedValue === item.address ? 'lucide:check' : 'lucide:copy'" class="size-3.5" />
            复制
          </Button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
