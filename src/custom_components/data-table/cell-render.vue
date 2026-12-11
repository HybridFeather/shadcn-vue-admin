<script lang="ts">
import type { PropType, Slot } from 'vue'

import { defineComponent } from 'vue'

/**
 * 渲染某个列上声明的默认插槽。
 * 列组件把插槽函数交给父表，父表用它渲染单元格，等价于 el-table-column 的默认插槽。
 */
export default defineComponent({
  name: 'TableCellRender',
  props: {
    render: {
      type: Function as PropType<Slot | undefined>,
      default: undefined,
    },
    scope: {
      type: Object as PropType<Record<string, any>>,
      required: true,
    },
  },
  setup(props) {
    return () => props.render?.(props.scope) ?? null
  },
})
</script>
