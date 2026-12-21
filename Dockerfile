# syntax=docker/dockerfile:1

# ---- build ----
FROM node:22.24.0-alpine3.25 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# VITE_ENABLE_MOCKS=false khi nối với backend thật (nginx sẽ cần proxy /api)
ARG VITE_ENABLE_MOCKS=true
ENV VITE_ENABLE_MOCKS=$VITE_ENABLE_MOCKS
RUN npm run build

# ---- runtime ----
FROM nginx:1.30.9-alpine3.24-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/healthz || exit 1
