FROM node:20-bookworm

# Chromium 运行依赖 + Apple 风格彩色 Emoji 字体
RUN apt-get update && apt-get install -y --no-install-recommends \
    fonts-noto-color-emoji \
    libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
    libgbm1 libasound2 libpango-1.0-0 libcairo2 libatspi2.0-0 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
  && npx playwright install chromium

COPY . .

ENV NODE_ENV=production \
    PORT=17395 \
    RSSHUB_BASE_URL=http://rsshub:1200

EXPOSE 17395

VOLUME ["/app/data"]

CMD ["node", "server/index.js"]
