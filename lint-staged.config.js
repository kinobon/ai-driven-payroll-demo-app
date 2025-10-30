module.exports = {
  "*.{ts,tsx,cts,mts,js,jsx,cjs,mjs}": [
    "pnpm exec prettier --cache --write",
    "pnpm exec eslint --fix --max-warnings=0"
  ],
  "*.{json,md,mdx,yml,yaml,css,scss,html}": [
    "pnpm exec prettier --cache --write"
  ]
};
