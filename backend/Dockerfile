FROM node:22

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3001

CMD ["sh", "-c", "npx prisma generate && until npx prisma db push; do echo 'Waiting for database...' && sleep 2; done && npm run start:dev"]