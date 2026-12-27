export default {
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async redirects() {
    return [{ source: "/", destination: "/login", permanent: false }];
  },
};