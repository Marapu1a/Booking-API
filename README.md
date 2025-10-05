# Booking API

Простая инструкция по запуску тестового проекта.

1. Скачайте репозиторий и перейдите в папку `api`.

2. Создайте файл `.env` в корне `api` и укажите строку подключения к вашей базе Postgres:

   ```env
   DATABASE_URL="postgresql://postgres:пароль@localhost:5432/bookings?schema=public"
   PORT=3001
   NODE_ENV=development
   ```

3. Выполните миграции и сиды:

   ```bash
   npx prisma migrate dev --name init
   npm run seed
   ```

4. Запустите сервер:

   ```bash
   npm run dev
   ```

5. Проверьте работу API:

   ```bash
   curl -X POST http://localhost:3001/api/bookings/reserve \
     -H "Content-Type: application/json" \
     -d '{"event_id":1,"user_id":"user123"}'
   ```

   В ответ получите JSON с созданной бронью.

6. Чтобы запустить тесты:

   ```bash
   npm test
   ```

   Все тесты (успешная бронь, повторная, sold out, гонка запросов) должны пройти успешно.

Проект полностью готов к демонстрации.
