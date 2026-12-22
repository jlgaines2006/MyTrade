FROM node:22-slim

WORKDIR /app

# Install dependencies for shared packages and price-update-service
COPY backend/backend-models/package*.json ./backend/backend-models/
COPY backend/backend-shared/package*.json ./backend/backend-shared/
COPY backend/price-update-service/package*.json ./backend/price-update-service/

RUN npm --prefix backend/backend-models ci \
 && npm --prefix backend/backend-shared ci \
 && npm --prefix backend/price-update-service ci

# Copy required source files
COPY backend/backend-common ./backend/backend-common
COPY backend/backend-models ./backend/backend-models
COPY backend/backend-shared ./backend/backend-shared
COPY backend/price-update-service ./backend/price-update-service

# Build price-update-service
WORKDIR /app/backend/price-update-service
RUN npm run build-price-update

EXPOSE 8080

CMD ["node", "dist/backend/price-update-service/price-update.server.js"]
