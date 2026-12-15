FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/app/backend/data/notes.db

WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && mkdir -p data && chown node:node data
COPY backend/src ./src
COPY frontend /app/frontend

USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
