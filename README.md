# Backend магазина обуви

REST API на Node.js, Express, Sequelize и PostgreSQL. Данные взяты из `mockData.json`, вариант A (обувь).

## Запуск

1. Создать базу данных `de_store` в PostgreSQL.

Если PostgreSQL не установлен, можно поднять его в Docker:

```bash
docker run -d --name de-store-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=de_store -p 5432:5432 postgres:16
```

2. Скопировать `.env.example` в `.env` и указать данные подключения.
3. Установить зависимости:

```bash
npm install
```

4. Заполнить базу:

```bash
npm run seed
```

Seed пересоздаёт таблицы и заново заливает данные, поэтому дубликатов не будет.

5. Запустить сервер:

```bash
npm run dev
```

Сервер работает на `http://localhost:4000`.

## Пользователи после seed

| id | login | role |
| --- | --- | --- |
| 1 | client1 | client |
| 2 | client2 | client |
| 3 | manager1 | manager |
| 4 | admin1 | admin |

## Эндпоинты

### Авторизация

```http
POST /api/auth/login
Content-Type: application/json

{ "login": "manager1" }
```

### Категории

```http
GET /api/categories
```

### Товары

```http
GET /api/products
GET /api/products?search=кроссовки
GET /api/products?categoryId=1&sort=price_asc
GET /api/products?sort=price_desc
GET /api/products/1
```

Для каждого товара возвращаются `discountPercent` и `finalPrice`. Даты стартовых заказов в seed сдвигаются относительно текущего месяца, чтобы скидка 25% проверялась как в `mockData.json`.

### Заказы

Для всех запросов нужен заголовок `x-user-id`.

```http
GET /api/orders
x-user-id: 3
```

```http
POST /api/orders
x-user-id: 1
Content-Type: application/json

{ "productId": 1, "quantity": 1 }
```

```http
PATCH /api/orders/1
x-user-id: 3
Content-Type: application/json

{ "status": "cancelled" }
```

```http
DELETE /api/orders/1
x-user-id: 4
```

Статусы заказа: `new`, `completed`, `cancelled`.

## Проверка

- `POST /api/auth/login` с существующим логином возвращает 200, с неизвестным 404.
- `GET /api/products` поддерживает поиск, категорию и сортировку.
- `POST /api/orders` проверяет остаток и списывает товар.
- `PATCH /api/orders/:id` при отмене возвращает остаток.
- `DELETE /api/orders/:id` доступен только администратору.

## Postman

В папке `postman` лежат готовая коллекция и окружение:

- `DemoShopBackend.postman_collection.json`
- `local.postman_environment.json`

Импортировать оба файла в Postman, выбрать окружение `Demo Shop Backend Local` и запустить коллекцию. В ней 17 запросов и проверки по всем пунктам задания.

## Скриншоты

В папке `screenshots` лежат скриншоты запуска коллекции и проверок API в Postman.
