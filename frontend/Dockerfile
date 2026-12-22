FROM node:22-slim AS builder

WORKDIR /app

# Shared model types imported by frontend/src/models/trade.ts
COPY backend/backend-models/package*.json ./backend/backend-models/
COPY frontend/package*.json ./frontend/

RUN npm --prefix backend/backend-models ci \
 && npm --prefix frontend ci

COPY backend/backend-models ./backend/backend-models
COPY frontend ./frontend

ARG VITE_TRADER_API_URL=http://localhost:8081/v1
ARG VITE_USER_API_URL=http://localhost:8082/v1
ARG VITE_TRADER_SOCKET_URL=http://localhost:8081/v1
ARG VITE_PRICE_SOCKET_URL=http://localhost:8080/v1

ENV VITE_TRADER_API_URL=$VITE_TRADER_API_URL
ENV VITE_USER_API_URL=$VITE_USER_API_URL
ENV VITE_TRADER_SOCKET_URL=$VITE_TRADER_SOCKET_URL
ENV VITE_PRICE_SOCKET_URL=$VITE_PRICE_SOCKET_URL

WORKDIR /app/frontend
RUN npm run build

FROM nginx:alpine

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
