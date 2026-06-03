# Database Design

The backend uses Spring Data JPA/Hibernate to generate and migrate the relational schema from the Java domain entities. The application does not hand-write SQL table creation scripts.

## Relational Database

Runtime database: H2 through JDBC.

Managed entities:

| Table | Source object | Main columns |
| --- | --- | --- |
| `users` | `com.example.demo.user.User` | `id`, `username`, `email`, `password` |
| `roles` | `com.example.demo.user.Role` | `id`, `name`, `description` |
| `permissions` | `com.example.demo.user.Permission` | `id`, `name`, `description` |
| `user_roles` | JPA many-to-many join | `user_id`, `role_id` |
| `role_permissions` | JPA many-to-many join | `role_id`, `permission_id` |
| `events` | `com.example.demo.event.Event` | `id`, `user_id`, `title`, `event_date`, `event_time`, `description`, `color`, `attended` |

Migration setting: `spring.jpa.hibernate.ddl-auto=update`.

## 3NF Argument

The generated relational schema is at least in Third Normal Form:

1. First Normal Form: every table has scalar columns, stable primary keys, and no repeating groups inside a row.
2. Second Normal Form: non-key attributes depend on the whole primary key. Join tables contain only the two foreign keys that define the relationship.
3. Third Normal Form: non-key attributes do not depend on other non-key attributes. Role data is stored in `roles`, permission data is stored in `permissions`, user data is stored in `users`, and event data is stored in `events`. Many-to-many relationships are represented through join tables instead of duplicated names or comma-separated values.

## CRUD, Statistics, And Filters

Event CRUD is implemented through `EventRepository` and `EventService`.

Filters are exposed through `GET /api/events` query parameters:

| Parameter | Meaning |
| --- | --- |
| `title` | Case-insensitive title substring |
| `fromDate` | Inclusive lower date bound, `YYYY-MM-DD` |
| `toDate` | Inclusive upper date bound, `YYYY-MM-DD` |
| `attended` | `true` or `false` attendance filter |

Statistics are served by `GET /api/statistics` and computed from persisted events.

## Role And Permission Infrastructure

The seed data creates two roles:

| Role | Permissions |
| --- | --- |
| `ADMIN` | `EVENTS_READ`, `EVENTS_WRITE`, `STATISTICS_READ`, `CHAT_USE`, `USERS_MANAGE` |
| `USER` | `EVENTS_READ`, `EVENTS_WRITE`, `STATISTICS_READ`, `CHAT_USE` |

Sign-up users receive the restricted `USER` role. The seeded demo account receives the `ADMIN` role.

## Chat Persistence

Real-time chat uses `/ws/chat`. Messages are stored in an append-only JSON document collection at `build/data/chat-documents.jsonl`, separate from the relational event/user schema, and can be read through `GET /api/chat/messages`.

## Network Deployment Note

CORS and WebSocket origins use origin patterns so the React client can run from a different physical or virtual machine. Start the backend with a bind address such as:

```powershell
$env:JAVA_HOME='C:\Users\Luca\.jdks\openjdk-25.0.2'
$env:Path="$env:JAVA_HOME\bin;$env:Path"
.\gradlew.bat bootRun --args='--server.address=0.0.0.0'
```

Then configure the frontend machine with `VITE_API_BASE_URL=http://<server-ip>:8080/api`.
