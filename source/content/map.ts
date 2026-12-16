export const modules=["Старт с нуля","Программирование и скрипты","Операционные системы","Компьютерные сети","Основы кибербезопасности","Безопасность веб-приложений","Криптография","Инструменты безопасности","Аудит и оценка безопасности","Сетевая безопасность","Облачная безопасность","DevSecOps и безопасная разработка","Форензика и реагирование на инциденты","Анализ программ и вредоносного ПО","Мониторинг безопасности и SIEM","Управление доступом и идентификацией","Продвинутые темы"]
export const courses=`0 base - Фундамент. Компьютер, ОС, терминал и сеть
1 py base Основы Python
1 script py,net Python для безопасности
1 bash linux Bash
1 ps windows PowerShell
1 git base Git и рецензирование
1 sql py Реляционные данные и SQL
1 client base Веб-клиент и мобильное приложение
1 js client JavaScript в приложениях
1 c py C и управление памятью
1 cpp c C++, Rust и Go
1 asm c,os Регистры и стек x86-64
1 regex py Регулярные выражения
1 algo py Алгоритмы и структуры данных
2 linux base Основы Linux
2 windows base Windows и серверы
2 os linux,windows Внутреннее устройство ОС
2 ad windows,net Active Directory
3 net base Основы сетей
3 http net HTTP и TLS
3 route net Сетевая инфраструктура
3 packets net Чтение сетевых записей
4 cia base Принципы ИБ
4 risk cia Модели угроз и риски
4 blue cia Работа синей команды
4 social base Социальная инженерия
4 cases risk Документированные инциденты
4 policy risk Политики и контроль
5 web http,js,sql Безопасность веб-приложений
5 input web Безопасная обработка ввода
5 session web Сессии и доступ
5 api session Защита API
6 crypto base Математика и шифрование
6 pki crypto,http Обмен ключами и PKI
6 pass crypto Защита паролей и новые алгоритмы
7 sensors packets Сетевые сенсоры
7 scanner web Отчёты о проверках
7 forensic asm Артефакты и инструменты
7 agent linux,windows Мониторинг узлов
8 scope cia,sensors Границы аудита
8 audit scope,session Проверка контролей
8 report scope Приоритет и отчётность
9 segment route Сегментация и фильтрация
9 avail segment,packets Устойчивость сети
9 wifi net Беспроводные сети
10 cloud cia,route Облачная инфраструктура
10 vendor cloud AWS, Azure и Google Cloud
10 kube cloud,linux Контейнеры и Kubernetes
11 ci git,cia Безопасный конвейер
11 supply ci Зависимости и поставка
12 ir policy,linux,windows Реагирование на инциденты
12 evidence ir,os Цифровая криминалистика
12 hunt ir Поиск угроз по журналам
13 files asm Исполняемые файлы
13 behavior files,ir Отчёты о поведении программ
14 siem linux,windows,net Журналы и корреляция
14 rules siem Правила обнаружения
14 intel siem Метрики и сведения об угрозах
15 kerb ad Каталоги и Kerberos
15 oidc session Федерация и SSO
15 mfa crypto,oidc MFA и ключи доступа
16 hardware os,pki Доверенная загрузка и IoT
16 mobile api,files Android и iOS
16 privacy api,cloud Браузер, ИИ и приватность`.split("\n").map(s=>{const [m,id,d,...name]=s.split(" ");return {m:+m,id,req:d==='-'?[]:d.split(','),name:name.join(' ')}})
export const track=["dns","journal","analyze","correlate","brief"]
