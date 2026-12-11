<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'

import type * as Types from '@/services/api/account/types'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import * as Api from '@/services/api/account'

const loading = ref(true)
const saving = ref(false)
const profile = ref<Types.ProfileInfo | null>(null)

/** 昵称首字母，用作头像占位 */
const initial = computed(() => (profile.value?.display_name || profile.value?.username || '?').slice(0, 1).toUpperCase())

/** 昵称默认只读，点「重命名」才进入编辑态 */
const editingNickname = ref(false)
const nicknameInput = ref('')

/** 拉取个人资料并回填表单 */
async function load() {
  loading.value = true
  try {
    const data = await Api.profile()
    profile.value = data
    nicknameInput.value = data.display_name
  }
  finally {
    loading.value = false
  }
}

/** 进入昵称编辑态 */
function startRename() {
  nicknameInput.value = profile.value?.display_name ?? ''
  editingNickname.value = true
}

/** 放弃修改，恢复成当前昵称 */
function cancelRename() {
  nicknameInput.value = profile.value?.display_name ?? ''
  editingNickname.value = false
}

/** 保存昵称 */
async function saveNickname() {
  const next = nicknameInput.value.trim()
  if (!next) {
    toast.error('请输入昵称')
    return
  }

  saving.value = true
  try {
    await Api.updateProfile({ display_name: next })
    if (profile.value)
      profile.value.display_name = next
    editingNickname.value = false
    toast.success('昵称已更新')
  }
  finally {
    saving.value = false
  }
}

onMounted(() => {
  load()
})
</script>

<template>
  <Card class="gap-0 p-6 shadow-none">
    <div class="grid gap-1">
      <span class="text-sm font-medium">个人资料</span>
      <span class="text-xs text-muted-foreground">这些信息会展示在账号菜单里</span>
    </div>

    <div class="flex items-center gap-4 mt-6">
      <Avatar class="size-16 rounded-full">
        <AvatarFallback class="text-lg rounded-full">
          {{ initial }}
        </AvatarFallback>
      </Avatar>
      <div class="grid gap-1">
        <span class="text-sm font-medium">{{ profile?.display_name || profile?.username || '—' }}</span>
        <span class="text-xs text-muted-foreground">头像由昵称首字母自动生成</span>
      </div>
    </div>

    <div class="grid gap-4 mt-6">
      <div class="grid gap-2 md:max-w-md">
        <Label for="account-username">用户名</Label>
        <Input id="account-username" :model-value="profile?.username ?? ''" disabled />
        <span class="text-xs text-muted-foreground">用户名创建后不可修改</span>
      </div>

      <div class="grid gap-2 md:max-w-md">
        <Label for="account-display-name">昵称</Label>
        <div class="flex items-center gap-2">
          <Input
            id="account-display-name"
            v-model="nicknameInput"
            placeholder="请输入昵称"
            :disabled="!editingNickname"
          />
          <template v-if="!editingNickname">
            <Button variant="outline" class="shrink-0" @click="startRename">
              <Icon icon="lucide:pencil" class="size-4" />
              重命名
            </Button>
          </template>
          <template v-else>
            <Button class="shrink-0" :disabled="saving" @click="saveNickname">
              {{ saving ? '保存中…' : '保存' }}
            </Button>
            <Button variant="ghost" class="shrink-0" @click="cancelRename">
              取消
            </Button>
          </template>
        </div>
      </div>

      <div class="grid gap-2 md:max-w-md">
        <Label for="account-email">邮箱</Label>
        <Input id="account-email" :model-value="profile?.email ?? ''" type="email" disabled />
        <span class="text-xs text-muted-foreground">邮箱是登录凭据，暂不支持修改</span>
      </div>
    </div>
  </Card>
</template>
