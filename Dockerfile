# Development image with hot reload. Use Dockerfile.production to deploy.
#
# Vite serves the source code to anyone who can reach the port, so publish it on
# localhost only: docker run --rm -p 127.0.0.1:3002:3002 <image>
FROM node:26-alpine

WORKDIR /app
RUN chown node:node /app
USER node

# Copied first, so dependencies are only installed again when they change.
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . .

EXPOSE 3002

# Inside a container Vite must listen on every interface to be reachable at all.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
