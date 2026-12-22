FROM node:22-slim

WORKDIR /app

# Install dependencies for shared packages, database, and user-service
COPY backend/backend-models/package*.json ./backend/backend-models/
COPY backend/backend-shared/package*.json ./backend/backend-shared/
COPY database/package*.json ./database/
COPY backend/user-service/package*.json ./backend/user-service/

RUN npm --prefix backend/backend-models ci \
 && npm --prefix backend/backend-shared ci \
 && npm --prefix database ci \
 && npm --prefix backend/user-service ci

# Copy required source files
COPY backend/backend-common ./backend/backend-common
COPY backend/backend-models ./backend/backend-models
COPY backend/backend-shared ./backend/backend-shared
COPY database ./database
COPY backend/user-service ./backend/user-service

# Build user-service
WORKDIR /app/backend/user-service
RUN npm run build-user-service

EXPOSE 8082

CMD ["node", "dist/backend/user-service/user.server.js"]
