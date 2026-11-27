# syntax=docker/dockerfile:1
# ---------- build ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---------- runtime ----------
FROM nginx:1.27-alpine
# Upstreams of the four microservices; override them to point at another host or a compose network.
ENV IAM_UPSTREAM=http://host.docker.internal:8081 \
    PORTFOLIO_UPSTREAM=http://host.docker.internal:8082 \
    ELIGIBILITY_UPSTREAM=http://host.docker.internal:8083 \
    ALERTS_UPSTREAM=http://host.docker.internal:8084
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
