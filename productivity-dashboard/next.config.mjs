/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["pg"],
    // Room for an uploaded background photo (they're resized in the browser first).
    serverActions: { bodySizeLimit: "4mb" },
  },
};
export default nextConfig;
