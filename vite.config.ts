import type { PluginOption } from 'vite'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { visualizer } from 'rollup-plugin-visualizer'
import { loadEnv } from 'vite'
import Layouts from 'vite-plugin-vue-layouts'
import { defineConfig } from 'vitest/config'
import VueRouter from 'vue-router/vite'

const RouteGenerateExclude = ['**/components/**', '**/layouts/**', '**/data/**', '**/types/**']

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  /**
   * 开发环境把 /api 代理到后端，浏览器看到的始终是同源请求。
   * 刷新令牌是 HttpOnly cookie，跨站会被 SameSite/Secure 掐掉，代理直接绕开这个问题，
   * 也让本地环境与线上 nginx 反代的部署形态保持一致。
   */
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:5297'

  return {
    plugins: [
      VueRouter({
        exclude: RouteGenerateExclude,
        dts: 'src/types/route-map.d.ts',
      }),
      vue(),
      tailwindcss(),
      ...(process.env.ANALYZE
        ? [visualizer({ gzipSize: true, brotliSize: true }) as PluginOption]
        : []),
      Layouts({
        defaultLayout: 'default',
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
      dedupe: ['vue'],
    },

    server: {
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
    },

    test: {
      // 默认 5 秒不够用：use-modal 那两个用例会 resetModules + 动态 import 整个
      // dialog/drawer 组件树，单独跑约 4 秒，全量并发时会被拖到 20 秒以上。
      testTimeout: 30_000,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        include: [
          'src/lib/**/*.ts',
          'src/services/**/*.ts',
          'src/stores/**/*.ts',
          'src/composables/**/*.ts',
          'src/utils/**/*.ts',
          'src/validators/**/*.ts',
          'src/router/guard/**/*.ts',
        ],
        exclude: ['src/**/*.d.ts'],
      },
    },
  }
})
