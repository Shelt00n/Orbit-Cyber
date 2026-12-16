# Orbit Cyber

**Локальное приложение для изучения кибербезопасности на macOS и Windows.**

![Version](https://img.shields.io/badge/version-2.0.0-2864de)
![Platform](https://img.shields.io/badge/macOS-13%2B-222222)
![Windows](https://img.shields.io/badge/Windows-10%2F11%20x64-0078d4)
![Architecture](https://img.shields.io/badge/architecture-Universal-667081)

Orbit Cyber объединяет учебные материалы по кибербезопасности и практику в одном приложении. Интерфейс на русском языке, приложение рассчитано на локальный запуск.

## Возможности

- Учебные материалы по Linux, сетям и основам кибербезопасности.
- Материалы и упражнения по Python.
- Встроенная среда Python.
- Светлая и тёмная темы интерфейса.
- Локальная работа без обязательного подключения к серверу.

## Установка

**Требования:** macOS 13 Ventura или новее; Mac с Apple Silicon или Intel.

1. Скачайте архив `Orbit Cyber.app.zip` из корня репозитория.
2. Распакуйте архив двойным щелчком в Finder.
3. Переместите `Orbit Cyber.app` в папку «Программы».
4. Откройте приложение.

Устанавливать Node.js или отдельную копию Python для готовой сборки не требуется.

Если macOS блокирует запуск, проверьте происхождение файла и параметры безопасности в разделе «Конфиденциальность и безопасность». Не отключайте системную защиту целиком.

## Установка на Windows

**Требования:** Windows 10 или 11 (x64), компонент Microsoft Edge WebView2 Runtime (в Windows 11 уже есть).

1. Скачайте архив `Orbit-Cyber-Windows-x64.zip` из корня репозитория.
2. Распакуйте его в удобную папку, например `C:\Users\<имя>\Programs`.
3. Запустите `Orbit Cyber\OrbitCyber.exe`.

Python уже встроен. Учебный код выполняется в изолированном процессе Windows (AppContainer): без доступа к сети и к файлам пользователя, с ограничением времени и памяти. Прогресс хранится в `%APPDATA%\Orbit Cyber\academy.json`.

Сочетания клавиш: Ctrl+K — поиск, Ctrl+Enter — проверка, Ctrl+, — настройки, Ctrl+1 — главная, Ctrl+W — закрыть окно.

Сборка из исходников (нужны Node.js и .NET SDK 8+):

```powershell
cd source
npm ci
npm test
powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1
```

## Структура сборки

```text
Orbit Cyber.app/
└── Contents/
    ├── MacOS/        # Исполняемые файлы
    ├── Resources/    # Интерфейс, материалы, иконка, Python и лицензии
    ├── Frameworks/   # Встроенная среда Python
    ├── Info.plist
    └── _CodeSignature/
```

## Проверка архива

SHA-256 исходного архива версии 2.0.0:

```text
d8c696ae09cfc8697fcf2013fe74892093332f3fc6ea546a3dd3ed4a2288d766
```

Проверка в терминале macOS:

```bash
shasum -a 256 "Orbit Cyber.app.zip"
```

## Разработка

Исходный код, уроки, тесты и сценарии сборки лежат в каталоге [source](source). Сборка для macOS описана в [source/README.md](source/README.md), для Windows — в разделе «Установка на Windows» выше.

Об ошибках и предложениях можно сообщать в [Issues](https://github.com/Shelt00n/Orbit-Cyber/issues).

Практические задания по безопасности следует выполнять только в собственных или явно разрешённых учебных средах.

## Лицензии

Условия лицензирования самого проекта пока не указаны. Уведомления о лицензиях сторонних компонентов включены в ресурсы приложения.

---

**Orbit Cyber** · [Shelt00n](https://github.com/Shelt00n)
