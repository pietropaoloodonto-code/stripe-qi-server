FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY dna-server.cjs dna.html locale.cjs premium.cjs recover.cjs boot.cjs ./
ENV NODE_ENV=production PORT=3000

EXPOSE 3000
CMD ["node","boot.cjs"]