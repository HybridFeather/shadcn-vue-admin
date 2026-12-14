<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { useI18n } from 'vue-i18n'

import { SidebarMenu, SidebarMenuItem } from '@/components/ui/sidebar'

const { t } = useI18n()
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <!--
        品牌标识：仅展示，不可点击，所以用 div 而不是 SidebarMenuButton（避免出现假的按钮语义）。
        高度对齐 SidebarMenuButton 的 lg 尺寸（h-12），否则在 h-14 的表头里会贴顶显示。
      -->
      <div
        class="flex items-center w-full h-12 gap-2 p-2 text-sm group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:size-8!"
      >
        <div class="flex items-center justify-center rounded-lg text-sidebar-primary-foreground bg-sidebar-primary aspect-square size-8 shrink-0">
          <Icon icon="lucide:boxes" class="size-4" />
        </div>
        <div class="grid flex-1 leading-tight text-left group-data-[collapsible=icon]:hidden">
          <span class="font-semibold truncate">{{ t('app.name') }}</span>
        </div>
      </div>
    </SidebarMenuItem>
  </SidebarMenu>
</template>
