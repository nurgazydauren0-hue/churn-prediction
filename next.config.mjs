/** @type {import('next').NextConfig} */
const nextConfig = {
  // статический сайт: открывается с любого хостинга и с ноутбука без интернета
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
};

export default nextConfig;
