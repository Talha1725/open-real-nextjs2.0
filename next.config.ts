import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    domains: ["sgp1.digitaloceanspaces.com", "openreal-storage", "openreal.io", "s3.us-east-1.amazonaws.com"],
    remotePatterns: [
      // Local development
      { protocol: "http", hostname: "localhost", port: "3000", pathname: "/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "3000", pathname: "/**" },
      // Internal/dev storage service
      { protocol: "http", hostname: "openreal-storage", pathname: "/**" },
      { protocol: "https", hostname: "openreal-storage", pathname: "/**" },
      // DigitalOcean Spaces (signed hero image URLs)
      { protocol: "https", hostname: "sgp1.digitaloceanspaces.com", pathname: "/**" },
      { protocol: "https", hostname: "**.digitaloceanspaces.com", pathname: "/**" },
      // AWS S3
      { protocol: "https", hostname: "s3.us-east-1.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "**.amazonaws.com", pathname: "/**" },
      // Platform domains
      { protocol: "https", hostname: "openreal.io", pathname: "/**" },
      { protocol: "https", hostname: "**.openreal.io", pathname: "/**" },
    ],
  },
};

export default nextConfig;
