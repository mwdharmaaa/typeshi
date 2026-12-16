# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
WORKDIR /app
ENV ELECTRON_CACHE=/root/.cache/electron
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --ignore-scripts --no-audit --no-fund \
    --fetch-retries=5 --fetch-retry-maxtimeout=120000 --fetch-timeout=600000
RUN node node_modules/electron/install.js \
  && npm rebuild node-pty

FROM deps AS build
WORKDIR /app
COPY tsconfig.json vite.config.ts index.html ./
COPY shared ./shared
COPY src ./src
COPY server ./server
COPY electron ./electron
COPY scripts ./scripts
COPY workspace ./workspace
COPY assets ./assets
COPY tests ./tests
COPY e2e ./e2e
COPY playwright.config.ts ./
RUN npm run build

FROM build AS test
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    xvfb xauth dbus-x11 fonts-liberation fonts-dejavu-core \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0 libcups2 libdrm2 \
    libgbm1 libgtk-3-0 libasound2 libx11-xcb1 libxcomposite1 libxdamage1 \
    libxfixes3 libxrandr2 libxkbcommon0 libpango-1.0-0 libcairo2 libegl1 \
    libxshmfence1 libdbus-1-3 libsecret-1-0 libglib2.0-0 libxss1 libxtst6 \
    libuuid1 libnotify4 libxext6 libxi6 libxcursor1 libxinerama1 libxrender1 \
  && rm -rf /var/lib/apt/lists/*
RUN npm run rebuild:electron

FROM build AS package
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends dpkg fakeroot \
  && rm -rf /var/lib/apt/lists/*
COPY packaging ./packaging
RUN npm run rebuild:electron \
  && npm run package:linux \
  && npm run package:deb

FROM scratch AS export
COPY --from=package /app/output/deb/ /
