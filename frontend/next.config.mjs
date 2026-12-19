/** @type {import('next').NextConfig} */
const nextConfig = {
  // Vercel handles output itself; standalone is only needed for the Docker image.
  output: process.env.VERCEL ? undefined : "standalone",
};

export default nextConfig;
