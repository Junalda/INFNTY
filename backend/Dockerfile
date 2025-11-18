FROM node:20-bullseye
WORKDIR /app
COPY backend/package*.json ./
COPY backend/tsconfig.json ./
RUN npm install
COPY backend/src ./src
COPY prisma ./prisma
RUN npx prisma generate --schema ./prisma/schema.prisma
CMD ["npm", "run", "dev"]
