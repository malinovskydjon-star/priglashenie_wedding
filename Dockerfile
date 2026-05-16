FROM node:18-alpine

WORKDIR /app

# Установка зависимостей
COPY package*.json ./
RUN npm ci --only=production

# Копирование всего проекта
COPY . .

# Создание директорий для данных и загрузок
RUN mkdir -p /data/uploads/photos /data/uploads/videos

EXPOSE 8080

ENV PORT=8080
ENV NODE_ENV=production
ENV DATA_DIR=/data
ENV UPLOADS_DIR=/data/uploads

VOLUME ["/data"]

CMD ["node", "server/index.js"]
