<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
router.replace('/errors/404')
</script>

<route lang="yaml">
meta:
  public: true
</route>
