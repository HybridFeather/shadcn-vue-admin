<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'

import { BasicPage } from '@/components/global-layout'
import { cn } from '@/lib/utils'

import ProfileSection from './modules/profile-section.vue'
import SecuritySection from './modules/security-section.vue'

/** 左侧分节 */
type SectionKey = 'profile' | 'security'

const SECTIONS: { key: SectionKey, label: string, icon: string }[] = [
  { key: 'profile', label: '个人资料', icon: 'id-card' },
  { key: 'security', label: '安全访问', icon: 'shield-check' },
]

const active = ref<SectionKey>('profile')
</script>

<template>
  <BasicPage title="账户设置" description="管理个人资料与账号安全">
    <div class="grid gap-6 md:grid-cols-[200px_1fr]">
      <!-- 左栏：分节导航，与 GitHub 的设置页一致 -->
      <nav class="flex flex-col gap-1">
        <button
          v-for="section in SECTIONS"
          :key="section.key"
          type="button"
          :class="cn(
            'flex items-center gap-2 rounded-md px-3 py-2 text-sm text-left transition-colors',
            active === section.key
              ? 'bg-muted font-medium text-foreground'
              : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
          )"
          @click="active = section.key"
        >
          <Icon :icon="`lucide:${section.icon}`" class="size-4" />
          {{ section.label }}
        </button>
      </nav>

      <!-- 右栏：当前分节的内容 -->
      <div class="min-w-0">
        <ProfileSection v-if="active === 'profile'" />
        <SecuritySection v-else />
      </div>
    </div>
  </BasicPage>
</template>

<route lang="yaml">
meta:
</route>
