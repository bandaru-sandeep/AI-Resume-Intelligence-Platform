FROM node:20-alpine

# Set environment
ENV NODE_ENV=production

WORKDIR /app

# Install build dependencies for better-sqlite3 compilation if needed
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

# Create directory for uploads
RUN mkdir -p uploads

EXPOSE 5000

CMD ["node", "server.js"]
