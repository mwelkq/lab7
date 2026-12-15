-- Скрипт ініціалізації бази даних.
-- Виконується образом postgres ОДИН РАЗ — під час першого запуску,
-- коли том із даними (pgdata) ще порожній.

CREATE TABLE IF NOT EXISTS inventory (
    -- Ідентифікатор речі: його формує база, він видимий користувачу
    id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- Назва обов'язкова: не NULL і не порожня
    inventory_name  VARCHAR(100) NOT NULL
                    CHECK (btrim(inventory_name) <> ''),

    -- Опис необов'язковий; «немає опису» — це порожній рядок, а не NULL
    description     VARCHAR(1000) NOT NULL DEFAULT '',

    -- Ім'я файлу фото в директорії --photos (сам файл у базі не зберігається)
    photo_file      VARCHAR(64) UNIQUE,
    -- Тип вмісту, визначений сервером за сигнатурою файлу
    photo_type      VARCHAR(32)
                    CHECK (photo_type IN ('image/jpeg', 'image/png', 'image/gif', 'image/webp')),

    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Фото або є (файл і тип), або немає зовсім
    CHECK ((photo_file IS NULL) = (photo_type IS NULL))
);
