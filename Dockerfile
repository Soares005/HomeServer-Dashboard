FROM node:20-alpine

WORKDIR /app

# Copiar ficheiros de dependências
COPY package*.json ./

# Instalar apenas as dependências de produção necessárias para o servidor
RUN npm install --omit=dev --ignore-scripts express dockerode

# Copiar o código do servidor
COPY server.js ./

EXPOSE 3100

CMD ["node", "server.js"]
