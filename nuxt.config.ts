export default defineNuxtConfig({
  compatibilityDate: '2026-12-24',
  devtools: { enabled: true },
  ssr: false,
  srcDir: 'src/',

  modules: ['@nuxtjs/tailwindcss'],

  tailwindcss: {
    cssPath: '~/assets/css/tailwind.css',
  },

  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      title: '已秋 & 忽晚',
      htmlAttrs: { lang: 'zh-CN' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#111321' },
        { name: 'description', content: '已秋与忽晚的小站：记录、日记、相册与一起走过的时间。' },
      ],
    },
  },

  runtimeConfig: {
    public: {
      // Publishable key 设计上就是公开的；环境变量可覆盖。service_role 绝不能放这里。
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || 'https://lmjykykexgmqcwdwlgrk.supabase.co',
      supabaseKey:
        process.env.NUXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY ||
        'sb_publishable_2m9lNHNqrirtXByU4mkIkw_EzGqiE3g',
    },
  },
})