FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY packages/ui/package.json ./packages/ui/
COPY apps/api/package.json ./apps/api/

RUN npm install --workspace=apps/api --include-workspace-root

COPY packages/ui ./packages/ui
COPY apps/api ./apps/api

RUN npx --workspace=apps/api prisma generate
RUN npm --workspace=apps/api run build

WORKDIR /app/apps/api
EXPOSE 3001

CMD ["sh", "-c", "npx prisma db push && npm start"]
