# Образ сервера інвентаризації: дві цілі з одного файлу.

# --- Спільна основа ---
FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
# Сюди монтується том для фото; власник — node, щоб програма
# могла створити в ньому піддиректорію
RUN mkdir /data && chown node:node /data

# --- Розробка: є nodemon (цю ціль запускає compose.yaml) ---
FROM base AS development
RUN npm ci
COPY . .
# Процес запускається від непривілейованого користувача node
USER node
# Повну команду з аргументами задає compose.yaml
CMD ["npx", "nodemon", "src/server.js"]

# --- Робочий сервер: без devDependencies і без інспектора ---
FROM base AS production
ENV NODE_ENV=production
RUN npm ci --omit=dev
COPY . .
USER node
ENTRYPOINT ["node", "src/server.js"]
