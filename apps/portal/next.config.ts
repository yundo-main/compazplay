import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@compazplay/registry", "@compazplay/sso"],
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/git", destination: "/git/index.html" },
        {
          source:
            "/git/:stage(01_init_stage|02_history_diff|03_rollback|04_branch_merge|05_github_remote|06_gitlab_ops)",
          destination: "/git/:stage/index.html",
        },
        { source: "/sw", destination: "/sw/index.html" },
        { source: "/data", destination: "/data/index.html" },
        {
          source:
            "/data/:stage(00_intro|01_data_analysis|02_stats_cleaning|03_hypothesis|04_regression|05_dashboard)",
          destination: "/data/:stage/index.html",
        },
        { source: "/python", destination: "/python/index.html" },
        {
          source:
            "/python/:stage(01_basics|02_collections_control|03_functions_io_modules|04_exceptions_regex|05_oop_classes|06_projects)",
          destination: "/python/:stage/index.html",
        },
        { source: "/docker", destination: "/docker/index.html" },
        {
          source:
            "/docker/:stage(01_containers|02_dockerfile|03_layers|04_volumes|05_network|06_compose)",
          destination: "/docker/:stage/index.html",
        },
        { source: "/ml", destination: "/ml/index.html" },
        {
          source:
            "/ml/:stage(01_ml_foundations|02_features_preprocessing|03_supervised_learning|04_evaluation_tuning|05_neural_networks|06_mlops_deployment)",
          destination: "/ml/:stage/index.html",
        },
        { source: "/hyperia", destination: "/hyperia/index.html" },
        {
          source:
            "/hyperia/:stage(01_semantic_html|02_css_layout|03_responsive_tokens|04_dom_events|05_accessibility_a11y|06_web_performance)",
          destination: "/hyperia/:stage/index.html",
        },
      ],
    };
  },
};

export default nextConfig;
