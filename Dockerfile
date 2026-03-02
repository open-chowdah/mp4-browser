FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

ENV PORT=8080
ENV MEDIA_ROOT=/media

EXPOSE 8080
CMD ["npm", "start"]
