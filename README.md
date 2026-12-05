# Queen Style — сайт салона маникюра и педикюра (Кишинёв)

Статический лендинг: HTML + CSS + JS, без сборки и npm. Весь контент — в `content.json`,
редактируется через панель `/admin` (Decap CMS).

## Файлы

| Файл | Что внутри |
|---|---|
| `index.html` | Разметка страницы, форма записи (Netlify Forms) |
| `styles.css` | Дизайн и адаптив |
| `app.js` | Загрузка `content.json`, RO/RU, вкладки прайса, форма |
| `content.json` | Все цены, услуги, мастера, тексты, контакты |
| `admin/` | Панель управления Decap CMS |
| `images/uploads/` | Фото работ (work-1…5.jpg) и всё, что загружают через CMS |
| `netlify.toml` | Настройки Netlify (сборка не нужна) |

## Публикация (GitHub + Netlify)

1. Создайте репозиторий на GitHub и загрузите в него все файлы (ветка `main`).
2. На netlify.com: **Add new site → Import an existing project → GitHub** → выберите репозиторий.
   Build command — пусто, Publish directory — `.` → **Deploy**.
3. Включите вход в админку:
   - **Site configuration → Identity → Enable Identity**;
   - **Registration** → *Invite only*;
   - **Services → Git Gateway → Enable**;
   - **Identity → Invite users** → укажите e-mail владельца.
4. Владелец открывает письмо-приглашение, задаёт пароль и заходит на `https://ваш-сайт.netlify.app/admin`.
5. Заявки с формы: **Netlify → Forms → booking**. Там же можно включить уведомления на e-mail
   (**Forms → Form notifications → Add notification → Email**).

> Если Netlify Identity в вашем аккаунте недоступен, в `admin/config.yml` можно заменить
> `backend: git-gateway` на `backend: { name: github, repo: ВАШ-ЛОГИН/ВАШ-РЕПОЗИТОРИЙ, branch: main }`
> и настроить вход через GitHub OAuth (см. документацию Decap CMS).

## Что можно менять в /admin

- **Прайс** — категории, услуги, длительность, цены (MDL) или диапазон цен, примечания на RU и RO.
- **Мастера** — имена, специализация, описание, фото.
- **Контакты и настройки** — телефон, Instagram, Facebook, часы работы, адрес на карте, фото в главном блоке, язык по умолчанию.
- **Тексты RU / RO** — заголовки, кнопки, подписи формы, преимущества.
- **Галерея** — фото работ с подписями (если удалить все фото, блок скроется).
- **Курсы** — текст блока «Курсы маникюра» и ссылка на Instagram преподавателя.

## Локальный просмотр

`content.json` загружается через `fetch`, поэтому открывать `index.html` двойным кликом нельзя —
нужен любой локальный сервер, например:

```
python -m http.server 8000
```

и затем http://localhost:8000. Отправка формы работает только на Netlify.
