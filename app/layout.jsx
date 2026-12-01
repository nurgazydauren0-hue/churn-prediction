import { Onest } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const onest = Onest({
  subsets: ['latin', 'cyrillic', 'cyrillic-ext'],
  variable: '--font-onest',
  display: 'swap',
});

export const metadata = {
  title: 'Прогноз оттока клиентов',
  description: 'Модель машинного обучения, которая оценивает, уйдёт ли клиент телеком-оператора, и объясняет почему.',
};

export const viewport = {
  themeColor: '#eef1f4',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={onest.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
