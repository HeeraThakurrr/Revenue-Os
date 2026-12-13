import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  // Keep repository instructions in the reviewed root AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
