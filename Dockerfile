FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN rm -f package-lock.json && npm install --include=dev --include=optional --no-audit --no-fund

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["./node_modules/.bin/tsx", "server.ts"]
