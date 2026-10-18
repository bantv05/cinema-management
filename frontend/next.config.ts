import type { NextConfig } from "next";

// Dia chi Spring Boot backend. Proxy qua Next de trinh duyet goi cung origin -> khong can cau hinh CORS.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Frontend goi /api/v1/..., backend khong co tien to (/movies, /categories...) nen bo /api/v1 khi chuyen tiep
        source: "/api/v1/:path*",
        destination: `${BACKEND_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
