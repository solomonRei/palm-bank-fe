# Palm Transactions — Web console

Бэк-офис консоль для учебного проекта [palm-transactions](../palm-transactions): заказы (journal / ACH),
счета клиентов, портфели, рынок, ребалансировка, алерты и политики лимитов.

Основа — open-source шаблон [shadcn-admin](https://github.com/satnaing/shadcn-admin) (MIT):
React 19 · Vite · TypeScript · Tailwind CSS 4 · shadcn/ui (Radix) · TanStack Router / Query / Table · Recharts.
Из шаблона оставлены каркас (сайдбар, хедер, командное меню ⌘K, темы, RTL, настройки внешнего вида),
таблицы и UI-компоненты; демо-страницы заменены экранами Palm.

## Экраны

| Раздел | Сервис | Что умеет |
|---|---|---|
| **Dashboard** | все | KPI, заказы по статусам и типам, тикер рынка (last vs EOD), последние заказы и открытые алерты |
| **Orders** | Eligibility | таблица с фильтрами; создание journal / ACH с **dry run** правил; карточка: жизненный цикл, история статусов, причины отказа, override требований к документам (HO), approve (HO, four-eyes) → submit (Idempotency-Key) → cancel, проводка в леджере |
| **Accounts** | IAM + EsPortfolio | холдинги (LAST / EOD), аллокация, cash / withdrawable / holds; активность; банки (привязка, micro-deposits, verify); money-movement флаги (HO); владельцы и профиль; документы SLOA / LOA / IRA с ADA-проверкой; FA счёта |
| **Market** | EsPortfolio | котировки со спарклайнами, сессия, закрытие торгового дня; график дневных баров (close / adj. close, объём) |
| **Rebalancing** | EsPortfolio | модель счёта, дрейф от целей с полосами допуска, превью сделок, исполнение, история оценок |
| **Alerts** | AlertService | live-поток через SSE (тосты + счётчик), фильтры, доставки по каналам, acknowledge |
| **Policies** | Eligibility | каталог лимитов, override по слоям (account → registration → account type → global → code), effective-значения для счёта |
| **Audit trail** | Eligibility | статистика проверок и журнал событий |

Логина нет, как и в бэкенде: в футере сайдбара выбирается **пользователь** IAM (по умолчанию `ho-helen`),
и при необходимости — пользователь, от имени которого он действует (имперсонация). Подробности — ниже.

## Роли, имперсонация и документы

### Роли

| Роль | Кто | Что видит и может |
|---|---|---|
| `HO` — Home Office | `ho-helen`, `ho-victor` | все счета и заказы; approve заказов, ADA-проверка документов, override требований к документам, money-movement флаги счёта, политики лимитов |
| `FA` — Financial Advisor | `fa-anna` (supervisor `ho-helen`), `fa-boris` (supervisor `ho-victor`) | только счета, которые он ведёт (`advisor` у счёта); создаёт заказы и загружает документы по ним |
| `CLIENT` | `client-a` … `client-d` (каждый привязан к party) | только счета своей party |

Видимость фильтрует бэкенд (`GET /api/iam/accounts`, `GET /api/orders` уже ограничены эффективным пользователем).
UI прячет или выключает (с подсказкой) действия, которые эффективному пользователю недоступны, но последнее слово
за бэкендом (`403 HO_REQUIRED`, `403 ACCOUNT_ACCESS_DENIED`, `403 APPROVER_NOT_AUTHORIZED`, `409 FOUR_EYES_VIOLATION`).
Approve: только HO и ни автор заказа, ни тот, кто создал его через имперсонацию.

### Имперсонация

Пункт «Impersonate…» в переключателе пользователя и в меню ⌘K показывает `GET /api/iam/users/{me}/impersonable`:
HO может действовать от имени любого FA или CLIENT, FA — от имени клиентов своих счетов, CLIENT — ни от чьего.
Перед стартом UI проверяет `GET /api/iam/users/{me}/impersonation/{target}` (`403 IMPERSONATION_DENIED` — отказ).
Пока имперсонация активна, над страницей висит жёлтая плашка «You (ho-helen) are acting as client-a · Stop».
Права в UI считаются по **эффективному** пользователю (тому, от чьего имени действуют). Смена вошедшего
пользователя сбрасывает имперсонацию; при любой смене кеш React Query сбрасывается и данные перезапрашиваются.
Заказ, созданный через имперсонацию, хранит `impersonatedBy` — карточка показывает «created by X (impersonated by Y)».

### Заголовки запросов

`src/lib/api/client.ts` добавляет к **каждому** запросу:

| Заголовок | Значение |
|---|---|
| `X-User` | вошедший (реальный) пользователь |
| `X-Impersonate` | пользователь, от чьего имени действуют; только во время имперсонации |
| `X-Correlation-Id` | новый `crypto.randomUUID()` на каждый запрос; сервер возвращает его в ответе |

В тосте ошибки API выводится короткий id (первые 8 символов), например `… · ref 1a2b3c4d`, — по нему
запрос находится в логах сервисов. Поля `createdBy` / `approvedBy` / `updatedBy` / `canceledBy` в теле
по-прежнему отправляются (эффективный пользователь) — бэкенд использует их как запасной вариант.
SSE-поток алертов (`EventSource`) заголовки передать не может и идёт без них.

### Документы и ADA

Документы счёта (LOA, SLOA, IRA_DISTRIBUTION_FORM) загружаются на вкладке **Accounts → Documents**
любым пользователем с доступом к счёту и проходят ADA (Account Document Approval):

| Статус | Значение |
|---|---|
| `ADA_PENDING` | загружен, ждёт проверки HO (не учитывается правилами) |
| `ADA_APPROVED` | одобрен HO, правила его принимают |
| `ADA_REJECTED` | отклонён HO (комментарий обязателен) |
| `ADA_EXPIRED` | истёк срок действия |
| `USED` | разовый LOA использован заказом |
| `REVOKED` | отозван |

### Override требований к документам

Если для заказа не хватает документа, eligibility отвечает `INELIGIBLE` с причиной `DOCUMENT_REQUIRED`
(сообщение начинается с кода условия, например `LOA_REQUIRED: …`). В панели Eligibility на карточке заказа есть
секция «Required documents» со статусом каждого требования: `MISSING`, `PENDING_ADA` (со ссылкой на вкладку
документов счёта) или `OVERRIDDEN`. HO может снять требование для конкретного заказа с обязательной причиной
(`POST /api/orders/{id}/document-overrides`) или вернуть его (`DELETE …/document-overrides/{overrideId}`);
после override заказ перепроверяется, а требование превращается в предупреждение `DOCUMENT_OVERRIDDEN`.

## Языки

Интерфейс на трёх языках: **English**, **Română**, **Русский**. Переключатель — в шапке (EN / RO / RU),
в меню ⌘K и на странице *Settings → Language*. Выбор хранится в localStorage; при первом заходе берётся
язык браузера. Числа, суммы, даты и «5 мин назад» форматируются через `Intl` в локали языка
(`en-US`, `ro-RO`, `ru-RU`). Тексты от сервисов (причины отказа правил, сообщения алертов, аудит)
приходят с бэкенда и остаются на английском.

Как устроено (`src/i18n`): маленькая типизированная обёртка без внешних библиотек.

```ts
export const orders = defineMessages({
  en: { title: 'Orders', rulesChecked: (n: number) => `${n} rules checked` },
  ro: { title: 'Ordine', rulesChecked: (n) => `${n} reguli verificate` },
  ru: { title: 'Заказы', rulesChecked: (n) => `Проверено правил: ${n}` },
})
const t = useMessages(orders)   // t.title, t.rulesChecked(21)
```

Английский словарь — эталон: если в `ro` или `ru` не хватает ключа или у функции другие параметры,
не соберётся TypeScript. Значения enum'ов бэкенда (статусы, типы счетов и заказов, роли…) переводит
`enumLabel()` из `src/i18n/common.ts`.

## Запуск

Нужны Node.js 22+ и npm. Сначала поднимите бэкенд (нужен Docker):

```bash
cd ../palm-transactions && docker compose up -d && ./scripts/seed-stocks.sh
```

### Dev

```bash
npm install
npm run dev        # http://localhost:5173
```

Vite проксирует запросы, поэтому CORS на бэкенде не нужен:

| Префикс | Сервис |
|---|---|
| `/api/iam` | IAM `:8081` |
| `/api/portfolio` | EsPortfolio `:8082` |
| `/api/alerts` | AlertService `:8084` |
| `/api/*` (остальное) | EligibilityService `:8083` |

Адреса переопределяются переменными `IAM_URL`, `PORTFOLIO_URL`, `ALERTS_URL`, `ELIGIBILITY_URL`.

### Docker

```bash
docker compose up -d --build   # http://localhost:3000
```

Образ: сборка на `node:22-alpine` → статика в `nginx:1.27-alpine`. Тот же роутинг делает
[`nginx/default.conf.template`](nginx/default.conf.template) (SSE без буферизации); upstream'ы задаются
переменными `IAM_UPSTREAM`, `PORTFOLIO_UPSTREAM`, `ELIGIBILITY_UPSTREAM`, `ALERTS_UPSTREAM`
(по умолчанию `host.docker.internal:808x`).

### Проверки

```bash
npm run build      # TypeScript + production-сборка
npm run lint
npm test           # Vitest в headless-браузере (один раз: npm run test:browser:install)
```

## Часы и бизнес-окно

EsPortfolio исполняет переводы только в рабочие часы брокера: пн–пт без праздников NYSE, 09:30–16:00 по Нью-Йорку.
Чтобы показать это без ожидания, в шапке есть переключатель часов ([`demo-clock.tsx`](src/components/demo-clock.tsx)):

- индикатор показывает время сервиса и состояние окна — зелёный «открыто», красный «закрыто»
  со временем следующего открытия;
- (только для HO) пресеты *Real time, Weekend, After cutoff, Before cutoff, Holiday, Midday, Next open* сдвигают часы
  EsPortfolio (`PUT /api/portfolio/demo-clock`); сдвинутые часы подсвечены янтарным;
- выбор пояса отображения: локальный, New York, Chișinău, UTC — все даты интерфейса форматируются в нём.

Заказ, отправленный при закрытом окне, остаётся в `PROCESSING` с причиной `AWAITING_BUSINESS_HOURS`
(показана серым — это не ошибка) и исполняется при открытии; на шаге проверки мастер заказа предупреждает
об ожидании и показывает ожидаемое время исполнения.

## Структура

```
src/
  lib/api/          types.ts — контракты сервисов; client.ts — axios; hooks.ts — TanStack Query
  i18n/             index.ts — языки и useMessages; common.ts — общие строки и enum'ы; messages/ — словари страниц
  stores/           session-store.ts — вошедший пользователь и имперсонация (localStorage)
  context/          alert-stream-provider.tsx — SSE подписка на алерты
  components/       app-header, status-badge, stat-card, data-table, pickers, ui (shadcn)
  features/         dashboard, orders, accounts, market, rebalance, alerts, policies, audit, settings
  routes/           файловые маршруты TanStack Router
```

## Sandbox-подсказки

- ACH: центы суммы `.01 / .02 / .03 / .04 / .10` — банк вернёт перевод с кодом R01 / R02 / R03 / R04 / R10.
- Привязка банка: кнопка «Peek sandbox amounts» подставляет суммы micro-deposits.
- Все данные вымышленные.

## Лицензия

MIT. Основано на [shadcn-admin](https://github.com/satnaing/shadcn-admin) © 2024 Sat Naing — см. [LICENSE](LICENSE).
