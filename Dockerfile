# Stage 1: Build Santa Tracker release bundle
FROM node:24-bookworm-slim AS web-build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
ENV NODE_OPTIONS="--max-old-space-size=4096"
RUN ln -sfn ../node_modules static/node_modules \
    && node ./release.js --default-only --baseurl=/_static/ --transpile=false --minify=true

# Stage 2: Build the Go static + /intl/<lang>/ rewrite server
FROM golang:1.26 AS go-build
WORKDIR /src
COPY .cloudbuild/staging/appengine/go.mod .cloudbuild/staging/appengine/http.go ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server http.go

# Stage 3: Minimal runtime image
FROM gcr.io/distroless/static-debian13:nonroot
WORKDIR /app
COPY --from=go-build /out/server ./server
COPY --from=web-build /app/dist/prod ./prod
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["./server"]
