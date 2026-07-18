FROM node:latest

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm i

COPY . ./

RUN npm run db:generate

RUN npm run build

EXPOSE 3002

CMD ["sh", "-c", "npm run db:migrate:deploy && npm run start:prod"]
