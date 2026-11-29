# One image: the server rebuilds the static site (astro build) whenever posts change,
# so the runtime keeps the source and node_modules.
FROM node:22-slim
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# Initial build with the built-in posts; on start the server rebuilds from the database.
RUN npm run build && mkdir -p /data && chown -R node:node /app /data

USER node
ENV NODE_ENV=production PORT=8787 DB_PATH=/data/portfolio.db
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://localhost:8787/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--no-warnings", "server/dist/server.mjs"]
