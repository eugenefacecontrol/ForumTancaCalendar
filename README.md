# Forum Tańca Calendar

Userscript добавляет «▦ Dodaj do kalendarza» к распознанным занятиям на [forumtanca.pl/grafik](https://forumtanca.pl/grafik). Доступны Apple Calendar (.ics), Google Calendar и скачивание ICS. Никаких событий без действия пользователя; нет GM API, логина или backend. Runtime dependencies отсутствуют. Название события включает короткое имя первого преподавателя, например «Bachata — Otko»; полные имена остаются в описании.

Обычное расписание школы — **шаблон дней недели**, а не датированный календарь. Дата автоматически берётся из текущей недели по Europe/Warsaw, включая прошедшие дни. Поле ввода скрыто под «Zmień datę»: там можно выбрать любую дату или сдвинуть её на ±неделю. Дата начала курса и день недели не ограничивают ручной ввод, поэтому можно добавить архивное занятие. Текущий шаблон не гарантирует историческое или будущее расписание школы. Экспорт создаёт одно событие, не подписку. Повторный импорт зависит от поведения календарного приложения.

## Карточки преподавателей

Наведите курсор на имя преподавателя в расписании; на телефоне нажмите имя. Для пары каждый преподаватель открывается отдельно. Карточка показывает фото, направления и биографию, если она опубликована школой. Работают клавиатурный фокус, Escape, закрытие кнопкой и нажатием снаружи.

Фото и профили взяты с [«Poznaj nas»](https://forumtanca.pl/o-nas), локальный публичный снимок находится в `src/data/instructors.json`. Биография обновляется из публичного JSON школьного чата при загрузке страницы, если эти данные доступны. Фото и направления остаются снимком; обновить их перед сборкой: `node scripts/instructors.mjs`. Приватных API-ключей нет. Если имени нет в снимке, оно остаётся обычным текстом. У Otko Bat и Wiktoria «Vika» Lassak на момент исследования фото есть, биографии пустые.

## Установка

Готовый файл: [`dist/forumtanca.user.js`](dist/forumtanca.user.js). [Установить из GitHub](https://raw.githubusercontent.com/eugenefacecontrol/ForumTancaCalendar/main/dist/forumtanca.user.js).

- **Windows / Chrome / Tampermonkey:** установите Tampermonkey, разрешите выполнение userscripts согласно подсказкам вашей версии Chrome/расширения. В Tampermonkey → Create a new script вставьте весь `dist/forumtanca.user.js` и сохраните. После публикации можно открыть GitHub release URL файла `.user.js` и подтвердить установку.
- **macOS / Chrome / Tampermonkey:** тот же порядок. ICS можно открыть скачанный в Calendar и подтвердить импорт.
- **macOS / Safari / Userscripts:** установите [Userscripts](https://github.com/quoid/userscripts), включите расширение Safari, предоставьте доступ к forumtanca.pl. Сохраните файл в выбранную директорию Userscripts или используйте установку из открытого `.user.js` URL через popup расширения.
- **iPhone / Safari / Userscripts:** откройте приложение Userscripts и выберите директорию скриптов; положите туда `forumtanca.user.js` через Files. В настройках Safari включите расширение и доступ к forumtanca.pl. Можно также открыть опубликованный `.user.js` URL и установить через popup Userscripts. Перезагрузите страницу расписания. [Инструкции автора Userscripts](https://github.com/quoid/userscripts#usage).

На странице выберите день → «Dodaj do kalendarza» → выберите способ экспорта. Менять дату не обязательно; при необходимости откройте «Zmień datę». Google открывает заполненную форму; сохранение остаётся за пользователем. Apple пытается передать ICS через системное Share Sheet, затем пользователь подтверждает импорт. Если передача файлов недоступна, скачивается ICS. На iPhone доступность Calendar в Share Sheet и открытие локального файла не гарантируются: используйте Google Calendar или перенесите ICS на Mac/PC для импорта. 2 декабря 2026 пользователь подтвердил на своём iPhone: кнопка Download ICS предлагает добавить событие в календарь. Версия iOS и расширения не уточнялись; другие конфигурации физически в этой среде не проверялись.

## Разработка и проверки

Требуется Node.js 24+ и npm.

```sh
npm ci
npx playwright install chromium webkit
npm run check
npm run test:smoke
```

`check`: ESLint → TypeScript → unit → build → fixture E2E (Chromium + WebKit/iPhone profile). Live smoke выполняется отдельно, зависит от доступности сайта. Browser binaries нужны только для тестов. Исследование можно повторить через `node scripts/research.mjs` и `node scripts/inspect.mjs`; обновление fixtures требует review из-за возможного изменения расписания.

Модули в `src/`: `parser.ts` — DOM + optional enrichment; `event.ts` — модель и Europe/Warsaw; `ics.ts` — RFC 5545 escaping, UTF-8 folding, CRLF, стабильный UID; `google.ts` — URL; `platform.ts` — File/Share/Blob; `ui.ts` — injection/dialog/observer; `index.ts` — entry point. Время преобразуется через IANA Europe/Warsaw в UTC для ICS и Google; несуществующие и неоднозначные часы в ночь DST отклоняются. Ошибка структуры приводит к пропуску карточки, а не угадыванию данных.

Зал и уровень доступны через публичный JSON школьного чата при однозначном совпадении. JSON может быть устаревшим или недоступным; тогда эти поля не добавляются. Время/название всегда из видимого расписания. Полная семантика отмен, замен, циклов и школьных закрытий не реализована, будущая дата требует проверки пользователем. Специальные расписания и неполные карточки не гарантируются. Подробные доказательства и ограничения: [docs/research.md](docs/research.md).

## GitHub и обновления

Репозиторий: [eugenefacecontrol/ForumTancaCalendar](https://github.com/eugenefacecontrol/ForumTancaCalendar). Push запускает CI. Release публикуется отдельно. Release workflow при публикации GitHub release проверяет проект и прикрепляет `forumtanca.user.js`. Перед release измените версию в package.json и package-lock.json через `npm version <version> --no-git-tag-version`; tag должен совпадать с `v<version>`.

При сборке в GitHub Actions переменная `GITHUB_REPOSITORY` автоматически задаёт реальные `@downloadURL` / `@updateURL` на `https://raw.githubusercontent.com/OWNER/REPOSITORY/main/dist/forumtanca.user.js`. Для локальной сборки после создания репозитория:

```sh
GITHUB_REPOSITORY=OWNER/REPOSITORY npm run build
```

Ссылки установки и обновления ведут на raw-файл `dist/forumtanca.user.js` в ветке `main` и не требуют release. По умолчанию локальная сборка использует `eugenefacecontrol/ForumTancaCalendar`; `GITHUB_REPOSITORY` позволяет переопределить репозиторий. Tampermonkey может проверять обновления по metadata; поведение Userscripts зависит от версии, ручная замена файла остаётся доступной. Публикация новых release выполняется через GitHub Releases.

В v1 не включены batch export, фильтры, подписки, GitHub Pages, регулярная генерация календарей или Chrome Extension. Модули модели и генераторов пригодны для этих расширений.
