# testdata-service-demo

Сервис на NestJS, который готовит детерминированные тестовые фикстуры, хранит их в PostgreSQL и поддерживает минимальный запас свободных записей через плановые проверки целостности и подписок. Внешние системы представлены in-repo mock-провайдером: исходящих вызовов к реальным платформам нет.

Это публичное демо для портфолио, основанное на реальном проекте, с обфусцированными данными.

## Стек

- NestJS 11, TypeScript
- Prisma 7 (`@prisma/client` + `@prisma/adapter-pg`) и PostgreSQL 15
- `@nestjs/schedule` для cron-задач
- `@nestjs/swagger` для OpenAPI по адресу `/api`
- Docker Compose для локального PostgreSQL
- GitHub Actions для CI (lint, build, аудит секретов)



## Архитектура

```mermaid
flowchart TB
  Client["HTTP-клиент / Swagger"]

  subgraph Nest["NestJS App"]
    FC["FixturesController"]
    SC["SchedulerController"]
    FS["FixturesService"]
    Sch["SchedulerService"]
    IC["IntegrityCheckService"]
    Sub["SubscriptionCheckService"]
    EM["EnsureMinimumService"]
    N["NotifierService"]
    PP["ProviderPort"]
    Mock["MockProvider<br/>in-memory"]
    DB["DatabaseService<br/>Prisma"]
  end

  PG[("PostgreSQL")]

  Client --> FC
  Client --> SC
  FC --> FS
  SC --> Sch
  FS --> DB
  FS --> PP
  Sch --> IC
  Sch --> Sub
  Sch --> EM
  Sch --> N
  IC --> DB
  IC --> PP
  Sub --> DB
  Sub --> PP
  Sub --> EM
  EM --> DB
  EM --> PP
  PP --> Mock
  DB --> PG

  Cron1["Cron: integrity-check<br/>каждые 15 мин"] --> Sch
  Cron2["Cron: subscription-check<br/>каждый час"] --> Sch
```

**Cron 1 — integrity-check** (каждые 15 минут):

1. проверить, что фикстуры ещё существуют в mock-провайдере
2. удалить использованные фикстуры старше `RETENTION_DAYS`
3. ensure-minimum по видам фикстур

**Cron 2 — subscription-check** (каждый час):

1. проверить фикстуры, связанные с подписками
2. ensure-minimum по состояниям подписок

**Ensure-minimum:** для каждого настроенного kind или state посчитать неиспользованные фикстуры в БД; если меньше `MIN_*`, создать недостающее через `ProviderPort.createEntity()` и сохранить результат.

**Provider port:** при `PROVIDER_MODE=mock` подключается in-memory mock. Placeholder-значения `API_*` / `AUTH_*` нужны только для формы конфига; mock их не вызывает.

## Быстрый старт

Нужны: Node.js 24+, Docker, npm.

```bash
cp .env.example .env
docker compose up -d
npm install
npm run db:generate
npm run db:migrate
npm run start:dev
```

Сервис слушает `http://localhost:3000`. Swagger UI: `http://localhost:3000/api`.

Опциональный seed:

```bash
npm run db:seed
```

Запуск в production-стиле (после сборки):

```bash
npm run build
npm run start:prod
```

Образ контейнера:

```bash
docker build -t testdata-service-demo .
```



## Endpoints


| Метод | Path                            | Описание                                                |
| ----- | ------------------------------- | ------------------------------------------------------- |
| GET   | `/fixtures/catalog`             | Каталог фикстур, сгруппированный по kind                |
| GET   | `/fixtures/:env/:kind`          | Взять одну свободную фикстуру и пометить использованной |
| POST  | `/fixtures/:kind`               | Создать фикстуру (`body`: `payload`, опционально `env`) |
| GET   | `/scheduler/integrity-check`    | Вручную запустить integrity-check                       |
| GET   | `/scheduler/subscription-check` | Вручную запустить subscription-check                    |
| GET   | `/api`                          | Swagger UI                                              |


Значения `:env`: `staging`, `demo`.  
Значения `:kind`: `account`, `staff`, `venue`, `coupon`, `badge`.

Ручные endpoints планировщика отвечают HTTP 409, если предыдущий запуск той же задачи ещё идёт.

## Переменные окружения


| Переменная             | Описание                                              | Пример / значение по умолчанию                                  |
| ---------------------- | ----------------------------------------------------- | --------------------------------------------------------------- |
| `PORT`                 | HTTP-порт                                             | `3000`                                                          |
| `NODE_ENV`             | Режим окружения                                       | `development`                                                   |
| `PRISMA_DATABASE_URL`  | Строка подключения к PostgreSQL                       | `postgresql://demo_user:change_me@localhost:5432/testdata_demo` |
| `POSTGRES_USER`        | Пользователь Postgres в Compose                       | `demo_user`                                                     |
| `POSTGRES_PASSWORD`    | Пароль Postgres в Compose (placeholder)               | `change_me`                                                     |
| `POSTGRES_DB`          | Имя БД Postgres в Compose                             | `testdata_demo`                                                 |
| `POSTGRES_PORT`        | Порт хоста, проброшенный на Postgres                  | `5432`                                                          |
| `PROVIDER_MODE`        | Реализация провайдера                                 | `mock`                                                          |
| `API_BASE_URL`         | Placeholder API base (mock не использует)             | `https://api.demo-platform.example`                             |
| `AUTH_BASE_URL`        | Placeholder auth base (mock не использует)            | `https://auth.demo-platform.example`                            |
| `AUTH_CLIENT_ID`       | Placeholder client id                                 | `demo_client`                                                   |
| `AUTH_CLIENT_SECRET`   | Placeholder secret                                    | `change_me`                                                     |
| `MIN_ACCOUNTS`         | Минимум свободных account-фикстур                     | `5`                                                             |
| `MIN_STAFF`            | Минимум свободных staff-фикстур                       | `3`                                                             |
| `MIN_VENUES`           | Минимум свободных venue-фикстур                       | `2`                                                             |
| `MIN_COUPONS`          | Минимум свободных coupon-фикстур                      | `5`                                                             |
| `MIN_BADGES`           | Минимум свободных badge-фикстур                       | `3`                                                             |
| `MIN_SUB_ACTIVE`       | Минимум active-подписок                               | `3`                                                             |
| `MIN_SUB_PENDING`      | Минимум pending-подписок                              | `2`                                                             |
| `MIN_SUB_EXPIRED`      | Минимум expired-подписок                              | `2`                                                             |
| `MIN_SUB_GIFT`         | Минимум gift-подписок                                 | `1`                                                             |
| `MIN_SUB_FROZEN`       | Минимум frozen-подписок                               | `1`                                                             |
| `RETENTION_DAYS`       | Через сколько дней удалять использованные фикстуры    | `7`                                                             |
| `NOTIFIER_WEBHOOK_URL` | Опциональный webhook для отчётов cron (пусто = no-op) | *(пусто)*                                                       |
| `LOG_LEVEL`            | `debug` для подробных логов                           | *(не задано)*                                                   |


Скопируйте `.env.example` в `.env` и при необходимости измените локально. Реальные секреты в git не коммитьте.

## Скрипты


| Скрипт                              | Назначение                          |
| ----------------------------------- | ----------------------------------- |
| `npm run start:dev`                 | Dev-сервер с watch                  |
| `npm run build`                     | Сборка в `dist/`                    |
| `npm run start:prod`                | Запуск собранного приложения        |
| `npm run lint`                      | ESLint                              |
| `npm run typecheck`                 | `tsc --noEmit`                      |
| `npm run audit:secrets`             | Скан брендинга / паттернов секретов |
| `npm run verify:imports`            | Проверка импортов через `tsc`       |
| `npm run db:generate`               | Генерация Prisma client             |
| `npm run db:migrate`                | Применение миграций (dev)           |
| `npm run db:seed`                   | Seed демо-данных                    |
| `npm run docker:up` / `docker:down` | Поднять / остановить Postgres       |




## Демо-безопасность

Проект намеренно нейтрализован:

1. Все иллюстративные URL используют зарезервированный домен `*.demo-platform.example` (RFC 2606). Это не реальные endpoints.
2. Единственная реализация провайдера — локальный mock. Он не выполняет сетевые вызовы к внешним сервисам.
3. Креды и токены в `.env.example` — placeholder (`change_me`, `demo_client`). Production-секретов в репозитории нет.
4. Браузерная автоматизация и платёжные сценарии в этот репозиторий не входят.
5. Payload фикстур синтетический и не совпадает со схемами корпоративных API.

Подробности и порядок сообщений об уязвимостях — в [SECURITY.md](SECURITY.md).

## Лицензия

MIT. См. [LICENSE](LICENSE).