<script setup lang="ts">
import { useRouter } from 'vue-router'

import Loading from '@/components/loading.vue'
import { HOME_PATH } from '@/constants/app'

const router = useRouter()
router.push({ path: HOME_PATH })
</script>

<template>
  <div class="flex items-center justify-center w-screen h-screen">
    <Loading />
  </div>
</template>

<route lang="yaml">
meta:
  layout: false
</route>
