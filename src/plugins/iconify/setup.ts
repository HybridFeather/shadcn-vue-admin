import { addCollection } from '@iconify/vue'

/**
 * 注册图标集
 *
 * 菜单图标由后端下发的字符串决定，不能在编译期静态 import 成组件，否则后端换一个图标
 * 就得前端改代码重新发版。这里把整套 lucide 图标离线注册进 iconify 运行时，
 * 之后 `<Icon icon="lucide:任意名字" />` 都能直接渲染，不发网络请求。
 *
 * 单独打包成一个 chunk：图标集有几百 KB，不该压在主包里，首屏也不必等它。
 * 代价是首次进入时图标会稍晚一帧出现，换来的是后端改图标无需前端改动。
 */
export async function setupIconify() {
  const { default: lucide } = await import('@iconify/json/json/lucide.json')
  addCollection(lucide as never)
}
