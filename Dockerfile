FROM mcr.microsoft.com/playwright:v1.56.1-noble

WORKDIR /app

# Install dependencies first (cached layer)
COPY package.json package-lock.json ./
RUN npm ci

# Copy project files (browsers already bundled in base image)
COPY . .

CMD ["npx", "playwright", "test", "--config=playwright.docker.config.js"]
