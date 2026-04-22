FROM node:20-slim

# Install OpenSSL (for Prisma) and wget (for the docker healthcheck)
RUN apt-get update -y && apt-get install -y openssl wget curl

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

RUN npm run prisma:generate
RUN npm run build

EXPOSE 8080

CMD ["sh", "-c", "npm run prisma:migrate && npm run start"]