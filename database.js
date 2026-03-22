const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'conference.db'));

// Инициализация таблиц
db.exec(`
  CREATE TABLE IF NOT EXISTS talks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    speaker TEXT NOT NULL,
    description TEXT,
    votes INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    talk_id INTEGER NOT NULL,
    ip_address TEXT NOT NULL,
    voted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (talk_id) REFERENCES talks(id),
    UNIQUE(talk_id, ip_address)
  );

  CREATE INDEX IF NOT EXISTS idx_votes_talk_ip ON votes(talk_id, ip_address);
`);

// Добавление тестовых докладов
const insertTalk = db.prepare(`
  INSERT INTO talks (title, speaker, description, votes)
  SELECT ?, ?, ?, 0
  WHERE NOT EXISTS (SELECT 1 FROM talks WHERE title = ?)
`);

const testTalks = [
  ['Введение в микросервисы', 'Алексей Иванов', 'Обзор архитектуры микросервисов и лучшие практики.\n\nВ докладе рассмотрим:\n• Что такое микросервисная архитектура и чем она отличается от монолита\n• Основные принципы построения микросервисов\n• Преимущества и недостатки подхода\n• Паттерны взаимодействия между сервисами\n• Практические кейсы внедрения микросервисов в крупных проектах\n\nДоклад будет полезен разработчикам и архитекторам, которые планируют переход на микросервисную архитектуру или хотят систематизировать свои знания.'],
  ['Оптимизация баз данных', 'Мария Петрова', 'Методы ускорения работы с большими данными.\n\nОсновные темы:\n• Анализ и оптимизация SQL-запросов\n• Индексы: когда и какие использовать\n• Партиционирование и шардирование данных\n• Кэширование результатов запросов\n• Выбор правильного движка хранения данных\n• Мониторинг производительности в реальном времени\n\nНа примере реальных проектов покажу, как ускорить работу БД в 10+ раз.'],
  ['Безопасность веб-приложений', 'Дмитрий Сидоров', 'Защита от XSS, CSRF и других уязвимостей.\n\nРазберём популярные уязвимости:\n• XSS (Cross-Site Scripting) — виды и защита\n• CSRF (Cross-Site Request Forgery) — токены и SameSite\n• SQL-инъекции и параметризованные запросы\n• Аутентификация и авторизация: лучшие практики\n• HTTPS, HSTS и безопасные заголовки\n• OWASP Top 10 — актуальный обзор\n\nДоклад для разработчиков, которые хотят писать безопасный код.'],
  ['CI/CD пайплайны', 'Елена Козлова', 'Автоматизация развертывания приложений.\n\nЧто обсудим:\n• Принципы непрерывной интеграции и доставки\n• Популярные инструменты: GitHub Actions, GitLab CI, Jenkins\n• Написание эффективных пайплайнов\n• Тестирование на каждом этапе\n• Стратегии деплоя: blue-green, canary, rolling\n• Откат изменений и мониторинг\n\nПокажу настройку CI/CD с нуля на реальном примере.'],
  ['Машинное обучение на практике', 'Николай Васильев', 'Реальные кейсы применения ML.\n\nПрактический обзор:\n• Когда ML действительно нужен, а когда — нет\n• Подготовка данных: 80% успеха проекта\n• Выбор моделей для разных задач\n• Обучение и валидация моделей\n• Деплой ML-моделей в продакшен\n• Мониторинг качества предсказаний\n\nРазберём кейсы из e-commerce, финтеха и медицины.']
];

for (const [title, speaker, description] of testTalks) {
  insertTalk.run(title, speaker, description, title);
}

module.exports = db;
