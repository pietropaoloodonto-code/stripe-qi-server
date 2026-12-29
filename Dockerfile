FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY pairs.cjs book.cjs cognitive.cjs couple.cjs build.js server.js quiz.js index.html nexo.css pipa.html love.cjs recovery.cjs recover.html ./
ENV NODE_ENV=production DB_PATH=/data/orders.sqlite PORT=3000
COPY love-sandbox.cjs ./
COPY dna-server.cjs dna.html locale.cjs recover.cjs premium.cjs blueprint.cjs dna-book.cjs ./
EXPOSE 3000
CMD ["node","love-sandbox.cjs"]