import { createRouter, createWebHistory } from 'vue-router'
import PregledView from '@/views/PregledView.vue'
import SezonaView from '@/views/SezonaView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: PregledView },
    { path: '/sezone/:id', component: SezonaView },
  ],
})

export default router
