FROM node:22-alpine AS frontend-build
WORKDIR /workspace/frontend
COPY ["Calendar Event Manager UI/package.json", "Calendar Event Manager UI/package-lock.json", "./"]
RUN npm ci
COPY ["Calendar Event Manager UI/index.html", "./"]
COPY ["Calendar Event Manager UI/postcss.config.mjs", "./"]
COPY ["Calendar Event Manager UI/vite.config.ts", "./"]
COPY ["Calendar Event Manager UI/src", "./src"]
RUN npm run build

FROM gradle:9.2.1-jdk25 AS build
WORKDIR /workspace
COPY build.gradle settings.gradle gradlew gradlew.bat ./
COPY gradle ./gradle
COPY src ./src
COPY --from=frontend-build /workspace/frontend/dist ./src/main/resources/static
RUN gradle bootJar --no-daemon

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/build/libs/*.jar app.jar
ENV PORT=10000
ENV SERVER_SSL_ENABLED=false
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "app.jar"]
