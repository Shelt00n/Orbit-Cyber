# Orbit Cyber 2.0

Локальное приложение для macOS 13+ на Swift, WebKit, React и TypeScript. Встроенный CPython выполняет учебные задания в отдельном процессе.

## Сборка из исходников

На Mac нужны Xcode Command Line Tools, Node.js 24 с npm и универсальная сборка Python 3.15 с python.org в /Library/Frameworks/Python.framework/Versions/3.15.

```bash
git clone https://github.com/Shelt00n/Orbit-Cyber.git
cd Orbit-Cyber/source
npm ci
npm test
npm run build
open "dist/Orbit Cyber.app"
```

Образ Orbit Cyber.dmg появится в каталоге source. Подпись локальная. Для сборки без образа используй bash scripts/build.sh --app.

## Структура

- src — интерфейс, модель заданий, хранение состояния.
- native — окно macOS и изолированный процесс Python.
- content — уроки, задания и экзамены. Начни с index.ts и map.ts. Редактируй chapters.txt и projects.txt, их производные обновляются при сборке.
- tests — проверки контента и интерфейса.
- scripts — генерация материалов, тестирование и упаковка.
