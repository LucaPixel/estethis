# Backend Framework Market Research

Application target: a REST backend for a calendar/event manager with persisted CRUD, server-side validation, pagination, statistics, asynchronous fake event generation, and websocket notifications.

## Assessment Criteria

| Criterion | Weight | Reason |
| --- | ---: | --- |
| REST productivity | 20 | The Bronze requirement is mostly CRUD and statistics endpoints. |
| Server-side validation | 20 | Invalid event, auth, pagination, and generator input must be rejected on the server. |
| Testing and coverage support | 20 | The lab requires tests for important CRUD operations and high coverage. |
| Websocket/background-task support | 15 | The Silver backend requires generated data and client notifications. |
| Community and documentation quality | 15 | The implementation must follow accepted community best practices and the manual. |
| Fit with existing project | 10 | The repository already contains a Java/Gradle backend and a React frontend. |

Scores are 1 to 5. Weighted score is `score * weight`.

## Benchmark

| Rank | Free backend stack | REST productivity | Validation | Tests/coverage | Async/websocket | Docs/community | Existing fit | Weighted score |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Spring Boot 4 + Java + Gradle + JUnit/MockMvc + Bean Validation | 5 | 5 | 5 | 5 | 5 | 5 | 500 |
| 2 | ASP.NET Core + C# + xUnit + SignalR | 5 | 4 | 5 | 5 | 5 | 2 | 450 |
| 3 | NestJS + TypeScript + Jest + class-validator + WebSockets | 4 | 5 | 4 | 4 | 4 | 3 | 405 |
| 4 | FastAPI + Python + Pydantic + pytest + WebSockets | 5 | 5 | 4 | 4 | 4 | 1 | 395 |
| 5 | Express.js + Node.js + Jest + express-validator + ws/socket.io | 4 | 3 | 4 | 4 | 5 | 3 | 375 |

## Competitor Notes

Spring Boot is the selected stack. It has first-party modules for REST controllers, Bean Validation integration, websocket support through `spring-boot-starter-websocket`, and Spring MVC testing with MockMvc. It also matches the existing Gradle project, so no migration is needed and there is no database dependency.

ASP.NET Core is a strong competitor. SignalR is excellent for server-pushed updates and the documentation is mature, but adopting it here would mean replacing the existing Java backend with a separate .NET project.

NestJS gives a structured TypeScript backend with validation pipes and Jest testing. It is a good fit for teams that want one language across frontend and backend, but it would still require a migration from the current Gradle/Spring layout.

FastAPI is very productive and has strong Pydantic validation. It is attractive for small APIs, but the existing project is not Python-based and the Java stack has better local continuity.

Express.js is flexible and widely used, but important features such as validation, websocket organization, and architectural boundaries depend more on extra libraries and team discipline than on the core framework.

## Decision

Use Spring Boot 4 with Java 25, Gradle, Bean Validation, Spring Web MVC, Spring Data JPA/Hibernate, H2, Spring WebSocket, JUnit, and JaCoCo.

Logical assertions for the lab defense:

| Assertion | Evidence |
| --- | --- |
| If the project already uses Spring Boot and the requirements are REST, validation, tests, and websocket notifications, then keeping Spring Boot minimizes implementation risk. | The repository already contains Spring Boot dependencies for web, validation, websocket, and testing. |
| If relational persistence must be generated from application domain objects, then the backend should use an ORM compatible with Spring Boot. | The selected stack uses Spring Data JPA/Hibernate repositories and generated H2 tables for users, roles, permissions, and events. |
| If maximum practical code coverage is required, then the stack must support controller/integration tests and unit tests. | Spring Boot's test starter and Spring MVC testing support cover HTTP behavior without manually running an external server, and JaCoCo reports coverage. |
| If Silver requires real-time client updates, then websocket support should be native or first-party. | Spring Boot documents websocket auto-configuration and integration through the websocket starter. |

## Primary References

- Spring Boot WebSockets: https://docs.spring.io/spring-boot/reference/messaging/websockets.html
- Spring Framework MockMvc testing: https://docs.spring.io/spring-framework/reference/testing/mockmvc.html
- Spring Boot testing: https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html
- ASP.NET Core SignalR: https://learn.microsoft.com/en-us/aspnet/core/signalr/introduction
- NestJS validation: https://docs.nestjs.com/techniques/validation
- NestJS testing: https://docs.nestjs.com/fundamentals/testing
- Express routing and middleware: https://expressjs.com/en/guide/routing.html and https://expressjs.com/en/guide/using-middleware.html
- FastAPI documentation: https://fastapi.tiangolo.com/
