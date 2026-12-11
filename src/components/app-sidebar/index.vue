<script setup lang="ts">
import { storeToRefs } from 'pinia'

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarRail } from '@/components/ui/sidebar'
import { useSidebarConfigStore } from '@/stores/sidebar-config'

import AppBrand from './app-brand.vue'
import { useSidebarData } from './data/sidebar-data'
import NavFooter from './nav-footer.vue'
import NavTeam from './nav-team.vue'

const { asideVariant } = storeToRefs(useSidebarConfigStore())
const { user, navMain } = useSidebarData()
</script>

<template>
  <Sidebar :variant="asideVariant" collapsible="icon" class="z-50">
    <SidebarHeader class="border-b h-14 py-1 group-data-[collapsible=icon]:justify-center">
      <AppBrand />
    </SidebarHeader>

    <SidebarContent>
      <NavTeam :nav-main="navMain" />
    </SidebarContent>

    <SidebarFooter class="border-t h-14 py-1 group-data-[collapsible=icon]:justify-center">
      <NavFooter :user="user" />
    </SidebarFooter>

    <SidebarRail />
  </Sidebar>
</template>
