// Таблица клиентов хранится компактно: категории — номерами, словарь значений рядом.
// Здесь она разворачивается в обычный массив объектов.

export const CATEGORICAL = [
  'gender', 'SeniorCitizen', 'Partner', 'Dependents',
  'PhoneService', 'MultipleLines', 'InternetService',
  'OnlineSecurity', 'OnlineBackup', 'DeviceProtection', 'TechSupport', 'StreamingTV', 'StreamingMovies',
  'Contract', 'PaperlessBilling', 'PaymentMethod',
];

export function decodeCustomers(data) {
  const rows = new Array(data.id.length);
  for (let i = 0; i < rows.length; i++) {
    const row = {
      id: data.id[i],
      tenure: data.tenure[i],
      MonthlyCharges: data.MonthlyCharges[i],
      TotalCharges: data.TotalCharges[i],
      risk: data.risk[i],
      inTest: data.in_test[i],
    };
    for (const [col, { values, codes }] of Object.entries(data.categorical)) {
      row[col] = values[codes[i]];
    }
    row.churned = row.Churn === 'Yes';
    rows[i] = row;
  }
  return rows;
}

// Только признаки, которые нужны модели
export function toModelInput(row) {
  const input = { tenure: row.tenure };
  for (const col of CATEGORICAL) input[col] = row[col];
  return input;
}
