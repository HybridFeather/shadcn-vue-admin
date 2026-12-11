<script setup lang="ts">
import type { IRecentRequest } from '@/services/api/dashboard/types'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatNumber, formatQuota, formatRelativeTime, formatSeconds } from '@/lib/format'

defineProps<{
  /** 最近请求记录 */
  rows: IRecentRequest[]
  /** 是否加载中 */
  loading?: boolean
}>()
</script>

<template>
  <Card class="shadow-none">
    <CardHeader class="pb-2">
      <CardTitle class="text-base">
        最近请求
      </CardTitle>
    </CardHeader>

    <CardContent class="px-0 pb-2">
      <Skeleton v-if="loading" class="h-[220px] mx-4" />
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead class="pl-4">
              时间
            </TableHead>
            <TableHead>模型</TableHead>
            <TableHead>令牌</TableHead>
            <TableHead class="text-right">
              输入/输出
            </TableHead>
            <TableHead class="text-right">
              耗时
            </TableHead>
            <TableHead class="text-right">
              消费
            </TableHead>
            <TableHead class="pr-4 text-right">
              状态
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="row in rows" :key="row.id">
            <TableCell class="pl-4 whitespace-nowrap text-muted-foreground">
              {{ formatRelativeTime(row.created_at) }}
            </TableCell>
            <TableCell class="font-medium">
              {{ row.model_name }}
            </TableCell>
            <TableCell class="text-muted-foreground">
              {{ row.token_name }}
            </TableCell>
            <TableCell class="text-right tabular-nums text-muted-foreground">
              {{ formatNumber(row.prompt_tokens) }} / {{ formatNumber(row.completion_tokens) }}
            </TableCell>
            <TableCell class="text-right tabular-nums">
              {{ formatSeconds(row.use_time) }}
            </TableCell>
            <TableCell class="text-right tabular-nums">
              {{ formatQuota(row.quota) }}
            </TableCell>
            <TableCell class="pr-4 text-right">
              <Badge :variant="row.success ? 'secondary' : 'destructive'" class="text-[11px]">
                {{ row.success ? '成功' : '失败' }}
              </Badge>
            </TableCell>
          </TableRow>
          <TableRow v-if="rows.length === 0">
            <TableCell colspan="7" class="py-10 text-center text-muted-foreground">
              暂无请求记录
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
