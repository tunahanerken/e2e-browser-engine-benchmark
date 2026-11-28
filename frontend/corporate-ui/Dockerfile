FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NODE_OPTIONS="--dns-result-order=ipv4first"

COPY package.json ./
RUN npm install --no-audit --no-fund --legacy-peer-deps --loglevel=warn

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/corporate-ui/browser /usr/share/nginx/html
EXPOSE 80
