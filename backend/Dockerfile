FROM eclipse-temurin:17-jdk AS build
WORKDIR /workspace

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw
COPY src/ src/
RUN ./mvnw -B -DskipTests package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /workspace/target/finance-0.0.1-SNAPSHOT.jar app.jar

EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=70", "-jar", "app.jar"]
