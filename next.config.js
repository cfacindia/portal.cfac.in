/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true }, // Skips heavy code checking
  typescript: { ignoreBuildErrors: true },
  swcMinify: false, // Turns off the heavy memory minifier
  experimental: {
    workerThreads: false,
    cpus: 1 // Forces the server to build slowly but safely using only 1 CPU core
  }
};
module.exports = nextConfig;