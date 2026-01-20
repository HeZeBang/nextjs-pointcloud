/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Enable Turbopack without any custom rules (we inline shaders in TS)
  turbopack: {},
};

export default nextConfig;
