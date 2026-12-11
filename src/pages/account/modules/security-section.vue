<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { ref } from 'vue'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import PasswordDialog from './password_dialog.vue'

/** 修改密码弹窗的显隐 */
const passwordVisible = ref(false)
</script>

<template>
  <Card class="gap-0 py-0 shadow-none">
    <div class="divide-y">
      <!-- 邮箱 -->
      <div class="flex items-center justify-between gap-4 px-6 py-4">
        <div class="flex items-center gap-3">
          <Icon icon="lucide:mail" class="size-5 shrink-0 text-muted-foreground" />
          <div class="grid gap-0.5">
            <span class="text-sm font-medium">邮箱</span>
            <span class="text-xs text-muted-foreground">已绑定 1 个邮箱</span>
          </div>
        </div>
        <Button variant="outline" class="shrink-0" disabled>
          管理
        </Button>
      </div>

      <!-- 密码 -->
      <div class="flex items-center justify-between gap-4 px-6 py-4">
        <div class="flex items-center gap-3">
          <Icon icon="lucide:ellipsis" class="size-5 shrink-0 text-muted-foreground" />
          <div class="grid gap-0.5">
            <span class="text-sm font-medium">密码</span>
            <span class="text-xs text-muted-foreground">已设置</span>
          </div>
        </div>
        <Button variant="outline" class="shrink-0" @click="passwordVisible = true">
          修改密码
        </Button>
      </div>
    </div>

    <PasswordDialog v-model="passwordVisible" />
  </Card>
</template>
