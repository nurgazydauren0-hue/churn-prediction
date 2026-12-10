"""Анализ ошибок итоговой модели на тестовой выборке.

Повторяет итоговую модель из churn_model.ipynb (те же данные, разбиение, признаки и C = 0.1)
и смотрит, на каких клиентах она ошибается при пороге 0.37.
Запуск из папки ml/:  python error_analysis.py
"""
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, OneHotEncoder, StandardScaler

warnings.filterwarnings('ignore', category=FutureWarning)  # scikit-learn 1.10+ предупреждает о параметре C
THRESHOLD = 0.37
DATA = Path(__file__).parent / 'data' / 'telco_customer_churn.csv'

raw = pd.read_csv(DATA)
df = raw.drop(columns='customerID').copy()
df['TotalCharges'] = pd.to_numeric(raw['TotalCharges'].astype(str).str.strip().replace('', '0'))
df['SeniorCitizen'] = df['SeniorCitizen'].map({0: 'No', 1: 'Yes'})
df['Churn'] = (df['Churn'] == 'Yes').astype(int)

NUM = ['tenure', 'MonthlyCharges', 'TotalCharges']
CAT = [c for c in df.columns if c not in NUM + ['Churn']]
RECODE = {c: {'No internet service': 'No'} for c in
          ['OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies']}
RECODE['MultipleLines'] = {'No phone service': 'No'}


def add_features(X):
    X = X.replace(RECODE)
    X['log_tenure'] = np.log1p(X['tenure'])
    return X


model = Pipeline([
    ('features', FunctionTransformer(add_features)),
    ('prep', ColumnTransformer([
        ('num', StandardScaler(), ['tenure', 'log_tenure']),
        ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), CAT),
    ])),
    ('model', LogisticRegression(C=0.1, max_iter=5000)),
])

X, y = df.drop(columns='Churn'), df['Churn']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
model.fit(X_train, y_train)

test = X_test.assign(churn=y_test, risk=model.predict_proba(X_test)[:, 1])
test['pred'] = (test.risk >= THRESHOLD).astype(int)
test['outcome'] = np.select(
    [(test.churn == 1) & (test.pred == 1), (test.churn == 1) & (test.pred == 0),
     (test.churn == 0) & (test.pred == 1)],
    ['TP: нашли ушедшего', 'FN: пропустили ушедшего', 'FP: лишнее предложение'],
    'TN: верно «останется»')

print('Матрица ошибок при пороге', THRESHOLD)
print(test.outcome.value_counts().sort_index().to_string(), '\n')

summary = test.groupby('outcome').agg(
    clients=('risk', 'size'),
    risk_median=('risk', 'median'),
    tenure_median=('tenure', 'median'),
    monthly_median=('MonthlyCharges', 'median'),
    month_to_month=('Contract', lambda s: (s == 'Month-to-month').mean()),
    fiber=('InternetService', lambda s: (s == 'Fiber optic').mean()),
    e_check=('PaymentMethod', lambda s: (s == 'Electronic check').mean()),
)
print(summary.round(2).to_string(), '\n')

fn = test[test.outcome.str.startswith('FN')]
print('Пропущенные ушедшие: по типу договора')
print(fn.Contract.value_counts().to_string(), '\n')
print('Доля пропущенных с риском ниже 0.2:', round((fn.risk < 0.2).mean(), 2))
