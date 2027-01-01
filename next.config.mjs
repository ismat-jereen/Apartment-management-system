// next.config.mjs
// Next.js settings. We only switch off the automatic AGENTS.md file
// (notes for AI coding tools) so it does not clutter the project.

/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
