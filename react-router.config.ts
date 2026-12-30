import type { Config } from "@react-router/dev/config";

export default {
  ssr: false,
  prerender: ({ getStaticPaths }) => getStaticPaths().filter((route) => !route.includes(":")),
} satisfies Config
