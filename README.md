# AI Agent with MCP & Telegram 🤖

Интеллектуальный помощник, построенный на базе архитектуры ИИ-агента. Бот использует **Model Context Protocol (MCP)** для управления локальной базой данных пользователей и может работать как в консоли, так и через Telegram.

## ✨ Основные функции
- **Автономное мышление:** Бот выполняет сложные цепочки команд (например: найти, создать и сразу отправить уведомление).
- **Индикация действий:** Прозрачность работы — бот сообщает в чат, какой инструмент он использует в данный момент.
- **Управление пользователями:** Создание, точечное удаление (имя + год), полная очистка базы и фильтрация по возрасту.
- **Двойной интерфейс:** Поддержка работы через терминал и Telegram-бота.

## 🛠 Технологический стек
- **Runtime:** Node.js (TypeScript)
- **LLM:** Groq (Llama 3.3) / Gemini
- **Frameworks:** Telegraf, MCP SDK, OpenAI SDK
- **Database:** Local JSON (UserService)

## 🚀 Как запустить

1. **Клонируйте репозиторий**
2. **Установите зависимости:**
   ```bash
   npm install


3. Настройте переменные окружения: Создайте файл .env и добавьте:

Фрагмент кода
OPENAI_API_KEY=ваш_ключ_groq
OPENAI_BASE_URL=[https://api.groq.com/openai/v1](https://api.groq.com/openai/v1)
OPENAI_MODEL_TOOLS=llama-3.3-70b-versatile
OPENAI_MODEL_TALK=llama-3.3-70b-versatile
TELEGRAM_BOT_TOKEN=ваш_токен_бота


4. Запустите проект:

Для консоли: npx ts-node src/index.ts --console

Для Telegram: npx ts-node src/index.ts --telegram (или npm run dev:tg)



📋 Доступные инструменты (MCP Tools)

create_user: Создает нового пользователя (требует имя и год).

users_list: Показывает всех участников.

delete_user_strict: Удаляет конкретного человека по двум параметрам.

clear_users: Полная очистка базы.

user_count: Статистика пользователей.