ARG NODE_IMAGE=node:22-alpine

FROM ${NODE_IMAGE} AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM build AS init
ENV NODE_ENV=production
CMD ["sh", "-c", "npm run db:init && node dist/seed.js"]

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/src/prisma/contract.json ./dist/prisma/contract.json
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
