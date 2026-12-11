<script setup lang="ts">
import { useColorMode } from '@vueuse/core'
import { useI18n } from 'vue-i18n'

import { CommandGroup, CommandItem } from '@/components/ui/command'

import CommandItemHasIcon from './command-item-has-icon.vue'

defineEmits<{
  click: []
}>()

const mode = useColorMode()
const { t } = useI18n()
</script>

<template>
  <CommandGroup :heading="t('commandMenu.theme')">
    <CommandItem :value="t('theme.modes.light')" @click="mode = 'light', $emit('click')">
      <CommandItemHasIcon :name="t('theme.modes.light')" icon="sun" />
    </CommandItem>
    <CommandItem :value="t('theme.modes.dark')" @click="mode = 'dark', $emit('click')">
      <CommandItemHasIcon :name="t('theme.modes.dark')" icon="moon" />
    </CommandItem>
    <CommandItem :value="t('theme.modes.system')" @click="mode = 'auto', $emit('click')">
      <CommandItemHasIcon :name="t('theme.modes.system')" icon="sun-moon" />
    </CommandItem>
  </CommandGroup>
</template>
