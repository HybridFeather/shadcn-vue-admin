<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
// import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/composables/use-auth'

// import GitHubButton from './github-button.vue'
// import GoogleButton from './google-button.vue'
import PrivacyPolicyButton from './privacy-policy-button.vue'
import TermsOfServiceButton from './terms-of-service-button.vue'
import ToForgotPasswordLink from './to-forgot-password-link.vue'

const { t } = useI18n()
const { login, loading } = useAuth()

const username = ref('')
const password = ref('')

/** 用户名允许填邮箱，格式交给后端判定 */
function handleSubmit() {
  if (!username.value || !password.value)
    return
  login({ username: username.value.trim(), password: password.value })
}
</script>

<template>
  <Card class="w-full max-w-sm">
    <CardHeader>
      <CardTitle class="text-2xl">
        {{ t('login') }}
      </CardTitle>
      <CardDescription>
        {{ t('auth.signIn.description') }}
        {{ t('auth.signIn.noAccount') }}
        <Button
          variant="link" class="px-0 text-muted-foreground"
          @click="$router.push('/auth/sign-up')"
        >
          {{ t('auth.signUp.title') }}
        </Button>
      </CardDescription>
    </CardHeader>
    <CardContent class="grid gap-4">
      <div class="grid gap-2">
        <Label for="username">
          {{ t('email') }}
        </Label>
        <Input id="username" v-model="username" placeholder="用户名或邮箱" required autocomplete="username" />
      </div>
      <div class="grid gap-2">
        <div class="flex items-center justify-between">
          <Label for="password">
            {{ t('password') }}
          </Label>
          <ToForgotPasswordLink />
        </div>
        <Input id="password" v-model="password" type="password" required placeholder="*********" autocomplete="current-password" @keyup.enter="handleSubmit" />
      </div>

      <Button class="w-full" :disabled="loading" @click="handleSubmit">
        <Spinner v-if="loading" class="mr-2" />
        {{ t('login') }}
      </Button>

      <!-- 第三方登录暂未开通，先隐藏；恢复时把下面几行和对应的 import 一起放开 -->
      <!--
      <Separator :label="t('auth.orContinueWith')" />

      <div class="flex flex-col items-center justify-between gap-4">
      <GitHubButton />
      <GoogleButton />
      </div>
-->
      <CardDescription>
        {{ t('auth.signIn.agreementPrefix') }}
        <TermsOfServiceButton />
        {{ t('auth.agreementAnd') }}
        <PrivacyPolicyButton />
      </CardDescription>
    </CardContent>
  </Card>
</template>
