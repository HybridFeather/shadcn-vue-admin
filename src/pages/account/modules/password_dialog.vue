<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import * as Api from '@/services/api/account'

const props = defineProps<{
  /** 弹窗显隐 */
  modelValue: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const submitting = ref(false)

const form = reactive({
  current_password: '',
  new_password: '',
  confirm_password: '',
})

const visible = computed({
  get: () => props.modelValue,
  set: (value) => {
    if (!value) {
      form.current_password = ''
      form.new_password = ''
      form.confirm_password = ''
    }
    emit('update:modelValue', value)
  },
})

/** 提交修改 */
async function handleSubmit() {
  if (!form.current_password) {
    toast.error('请输入旧密码')
    return
  }
  if (form.new_password.length < 8) {
    toast.error('新密码至少 8 位')
    return
  }
  if (form.new_password !== form.confirm_password) {
    toast.error('两次输入的新密码不一致')
    return
  }

  submitting.value = true
  try {
    await Api.changePassword({
      current_password: form.current_password,
      new_password: form.new_password,
    })
    toast.success('密码已修改')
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
    <DialogContent class="sm:max-w-[440px]">
      <DialogHeader>
        <DialogTitle>修改密码</DialogTitle>
        <DialogDescription>
          修改后其他设备上的登录状态会失效，需要用新密码重新登录。
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-4">
        <div class="grid gap-2">
          <Label for="password-current">旧密码</Label>
          <Input
            id="password-current"
            v-model="form.current_password"
            type="password"
            autocomplete="current-password"
          />
        </div>
        <div class="grid gap-2">
          <Label for="password-new">新密码</Label>
          <Input
            id="password-new"
            v-model="form.new_password"
            type="password"
            autocomplete="new-password"
          />
          <span class="text-xs text-muted-foreground">至少 8 位</span>
        </div>
        <div class="grid gap-2">
          <Label for="password-confirm">确认新密码</Label>
          <Input
            id="password-confirm"
            v-model="form.confirm_password"
            type="password"
            autocomplete="new-password"
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="visible = false">
          取消
        </Button>
        <Button :disabled="submitting" @click="handleSubmit">
          {{ submitting ? '提交中…' : '更新密码' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
