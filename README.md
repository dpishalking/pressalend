# Мир в день вашего рождения — Retro Pressa

Production-ready веб-приложение: пользователь вводит данные о близком человеке и получает персональную страницу о мире в день его рождения. Сервис квалифицирует лид и предлагает оригинальную газету Retro Pressa.

## Стек

- Next.js (App Router) + TypeScript strict
- Tailwind CSS
- PostgreSQL + Prisma
- Zod, React Hook Form
- jose + argon2 (админ-сессии)
- Docker / Docker Compose
- Vitest + Playwright

## Быстрый старт

### 1. Переменные окружения

```bash
cp .env.example .env
```

Обязательные для production:

- `DATABASE_URL`
- `NEXT_PUBLIC_APP_URL`
- `AUTH_SECRET` (≥ 32 символа)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`

Хеш пароля администратора:

```bash
node scripts/hash-admin-password.mjs 'your-strong-password'
```

Вставьте результат в `ADMIN_PASSWORD_HASH`.

### 2. Запуск через Docker Compose

```bash
docker compose up --build
```

Приложение: http://localhost:3000  
Админка: http://localhost:3000/admin/login  
Health: http://localhost:3000/api/health

Seed (только development):

```bash
docker compose exec app npm run db:seed
```

### 3. Локальный запуск без контейнера приложения

Нужен PostgreSQL (можно только `db` из Compose):

```bash
docker compose up -d db
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

## Команды

| Команда | Назначение |
| --- | --- |
| `npm run dev` | Разработка |
| `npm run build` | Production build |
| `npm start` | Запуск standalone/production |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit-тесты Vitest |
| `npm run test:e2e` | Playwright E2E |
| `npm run db:migrate` | Миграции (dev) |
| `npm run db:deploy` | Миграции (prod) |
| `npm run db:seed` | Seed редакционных данных |

## Переменные окружения

См. `.env.example`.

Необязательные интеграции (приложение работает без них):

- `LLM_*` — тексты через LLM, иначе шаблоны
- `TMDB_API_KEY` — фильмы и постеры, иначе seed
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` — загрузка фото; без них upload отключён
- `CRM_WEBHOOK_*` — отправка лида в CRM
- `TELEGRAM_*` — уведомления менеджеру
- `NEXT_PUBLIC_GTM_ID` / `NEXT_PUBLIC_GA_MEASUREMENT_ID` / `NEXT_PUBLIC_METRIKA_ID`
- `PROVIDER_CONTACT_EMAIL` — User-Agent для Wikidata/Wikimedia

## Основные маршруты

### Пользователь

- `/` — лендинг
- `/create` — мастер создания
- `/story/[slug]?access=...` — приватный выпуск владельца
- `/story/[slug]?share=...` — публичная ссылка после явной публикации
- `/story/[slug]/print` — печать / PDF
- `/examples` — примеры подарков

Модель доступа: `docs/P0_ACCESS_MODEL.md`.

### API

- `POST /api/stories` → `{ slug, accessToken, deleteToken }`
- `GET /api/stories/:slug?access=...` или `?share=...`
- `POST /api/stories/:slug/lead` (нужен access)
- `POST /api/stories/:slug/gift-request` (нужен access)
- `POST /api/stories/:slug/share` — publish/revoke
- `DELETE /api/stories/:slug` — body `{ "token": "..." }`, без query token
- `POST /api/stories/:slug/events`
- `POST /api/upload`
- `GET /api/locations/search`
- `GET /api/health`

### Админка

- `/admin/login`
- `/admin/dashboard`
- `/admin/leads`
- `/admin/stories`
- `/admin/curated-data`
- `/admin/prices`
- `/admin/webhook-jobs`

## Деплой на Timeweb Cloud (основной вариант — App Platform)

1. Создайте GitHub-репозиторий и загрузите код.
2. В Timeweb App Platform создайте приложение.
3. Подключите репозиторий.
4. Выберите сборку через Docker (`Dockerfile` в корне) или Node/Next.js backend.
5. Добавьте переменные из `.env.example`.
6. Подключите управляемую PostgreSQL и укажите `DATABASE_URL`.
7. Укажите `NEXT_PUBLIC_APP_URL` на ваш домен.
8. Подключите домен и проверьте HTTPS.
9. При первом запуске контейнер выполняет `prisma migrate deploy`.
10. Проверьте `https://your-domain/api/health`.
11. Создайте администратора через `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH`.
12. Seed запускайте только в development; тестовые цены помечены `isTestData` и не показываются без `isApproved`.

Приложение слушает `PORT=3000` и `HOSTNAME=0.0.0.0`.  
PostgreSQL не хранится внутри контейнера приложения — используйте внешнюю БД Timeweb.

## Деплой на VPS Timeweb

1. Ubuntu + Docker + Docker Compose.
2. Скопируйте проект, создайте `.env`.
3. Поднимите внешний Postgres или сервис `db`.
4. `docker compose up -d --build`.
5. Nginx как reverse proxy (пример: `docker/nginx.conf`).
6. HTTPS через Let’s Encrypt / certbot.
7. Авторестарт через Docker restart policy.
8. Бэкапы PostgreSQL по cron.
9. Обновление: `git pull && docker compose up -d --build`.

## Принцип достоверности

- Факты приходят только из провайдеров / редакционной БД.
- ИИ не создаёт факты, только стилизует текст.
- У каждого факта есть `exactness` и источник.
- При ошибках внешних API генерация завершается с partial success.

## Что готово в MVP

- Мастер создания и preview с lead gate
- Персональная страница `/story/[slug]`
- Fallback без TMDB / LLM / S3 / Wikidata
- Скоринг лида и webhook / Telegram
- Админка: лиды, истории, цены, curated, webhook jobs
- Docker production build
- Unit и E2E тесты
- SEO для маркетинговых страниц; story — `noindex`

## Следующая версия

- Более богатая редакционная база цен и музыки по странам
- Очередь повторных webhook с worker
- Мультиязычность UI (en/es/de/it)
- Динамический OG-image на сервере
- Расширенная CRM-интеграция и A/B тексты коммерческого блока
