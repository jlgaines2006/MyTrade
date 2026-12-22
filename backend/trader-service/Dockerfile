FROM node:22-slim

WORKDIR /app

# Install dependencies for shared packages, database, and trader-service
COPY backend/backend-models/package*.json ./backend/backend-models/
COPY backend/backend-shared/package*.json ./backend/backend-shared/
COPY database/package*.json ./database/
COPY backend/trader-service/package*.json ./backend/trader-service/

RUN npm --prefix backend/backend-models ci \
 && npm --prefix backend/backend-shared ci \
 && npm --prefix database ci \
 && npm --prefix backend/trader-service ci

# Copy required source files
COPY backend/backend-common ./backend/backend-common
COPY backend/backend-models ./backend/backend-models
COPY backend/backend-shared ./backend/backend-shared
COPY database ./database
COPY backend/trader-service ./backend/trader-service

# Build trader-service
WORKDIR /app/backend/trader-service
RUN npm run build-trader-service

EXPOSE 8081

CMD ["node", "dist/backend/trader-service/trader.server.js"]
