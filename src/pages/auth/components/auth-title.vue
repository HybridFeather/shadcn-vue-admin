<script setup lang="ts">
import { useColorMode } from '@vueuse/core'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { SITE_CONFIG } from '@/config/site'

const { t } = useI18n()
const mode = useColorMode()
const logo = computed(() => mode.value === 'dark' ? SITE_CONFIG.logo.dark : SITE_CONFIG.logo.light)
</script>

<template>
  <h1 class="flex items-center gap-2 text-xl font-bold">
    <img :src="logo">

    <span>{{ t('app.name') }}</span>
  </h1>
</template>
