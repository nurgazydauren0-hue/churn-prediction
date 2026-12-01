# Прогнозирование оттока клиентов

Учебный проект по машинному обучению: модель предсказывает, уйдёт ли клиент телеком-оператора, а сайт показывает данные, сравнение моделей и живой прогноз на трёх языках (русский, казахский, английский).

**Сайт:** https://churn-prediction-blush-one.vercel.app

[![Открыть в Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/nurgazydauren0-hue/churn-prediction/blob/main/ml/churn_model.ipynb)

Данные — открытый набор [IBM Telco Customer Churn](https://github.com/IBM/telco-customer-churn-on-icp4d): 7 043 клиента, 21 колонка, ушли 26,5%.

## Что внутри

```
ml/
  churn_model.ipynb    ноутбук: очистка, анализ, 4 модели, порог, выгрузка
  data/                исходный CSV
  site_data/           результаты ноутбука для сайта (модель, метрики, графики)
  requirements.txt
app/                   страницы сайта (Next.js)
components/            меню, графики, анимации, переводы
i18n/                  тексты: ru.js, kk.js, en.js
lib/model.js           та же логистическая регрессия, пересчитанная на JavaScript
scripts/               подготовка данных, проверка модели, сервер для готового сайта
design/variants.html   три варианта оформления, из которых выбран «Сигнал»
```

## Запуск сайта

Нужен Node.js 20.9 или новее.

```
npm install
npm run dev
```

Сайт откроется на http://localhost:3000.

## Готовая версия (для защиты без интернета)

```
npm run build
npm run preview
```

`build` собирает статический сайт в папку `out/`, `preview` открывает его на http://localhost:3000 без интернета. Папку `out/` можно выложить на любой хостинг (Vercel, GitHub Pages, Netlify).

## Модель

**Локально** (нужен Python 3.10+):

```
python -m venv .venv
.venv\Scripts\activate
pip install -r ml/requirements.txt jupyter
jupyter notebook ml/churn_model.ipynb
```

Выполните все ячейки: ноутбук обновит `ml/site_data/`, а сайт подхватит новые файлы при следующем `npm run dev` или `npm run build`.

**В Google Colab:** откройте [ноутбук в Colab](https://colab.research.google.com/github/nurgazydauren0-hue/churn-prediction/blob/main/ml/churn_model.ipynb) и выберите «Среда выполнения → Выполнить все». На предупреждение, что блокнот создан не Google, ответьте «Всё равно запустить». Датасет скачается сам. Готовые файлы появятся в папке `site_data` слева, для сайта их нужно скопировать в `ml/site_data/`. Изменения из Colab на GitHub не попадают; свою версию можно сохранить через «Файл → Сохранить копию на Диске».

## Проверка

```
npm run check
```

Сравнивает прогнозы сайта с прогнозами scikit-learn на всех 1 409 клиентах тестовой выборки.

## Итоги

| | ROC-AUC, кросс-валидация | ROC-AUC, тест |
|---|---|---|
| Дерево решений | 0,829 | 0,824 |
| Логистическая регрессия | 0,846 | 0,841 |
| Случайный лес | 0,847 | 0,843 |
| Градиентный бустинг | 0,848 | 0,845 |
| **Итоговая модель** (логистическая регрессия, доработанные признаки) | **0,850** | **0,848** |

При пороге 0,37 модель находит 69,5% уходящих клиентов, точность 58%.
