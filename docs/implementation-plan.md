# Implementation plan — MVP

1. Исследовать реальные desktop/mobile DOM и Fetch/XHR, сохранить очищенные fixtures и выводы. Решение по итогам: DOM-first, необязательный публичный JSON, явный выбор даты из-за недельного шаблона.
2. Создать независимые TypeScript модули: event и IANA-конвертация, parser, ICS, Google URL, platform, UI, entry point. Только dev dependencies.
3. Реализовать MutationObserver, кнопки и доступный modal dialog. Поддержать неизвестные поля без выдуманных значений, fail-closed при изменении структуры.
4. Unit: UTC/DST, escaping/folding, Google URL, дата/ночное занятие. E2E: реальные fixtures desktop/mobile, динамический DOM, отсутствие дублей, выбор недели, share/download fallback. Отдельно live smoke и сохранённые screenshots.
5. Сборка IIFE с metadata; GitHub Actions для checks и release attachment. Installation README и точные ограничения iOS.

Расширения остаются вне v1: batch selection, фильтры, подписки, Pages, автообновляемые серверные ICS, Chrome Extension. Event model и независимые генераторы допускают повторное использование.
