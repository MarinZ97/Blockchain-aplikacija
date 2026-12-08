import { createRouter, createWebHistory } from 'vue-router'
import PregledView from '@/views/PregledView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [{ path: '/', component: PregledView }],
})

export default router
