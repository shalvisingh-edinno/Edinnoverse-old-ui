import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const modelsCdn = (
  process.env.NEXT_PUBLIC_MODELS_CDN_BASE_URL || 'https://models.edinnoverse.com'
).replace(/\/$/, '');

/**
 * NEXT_PUBLIC_* values are inlined at build time, so if this one is missing from
 * the build environment the app silently ships with the optimized assets off —
 * which looks identical to a deploy that worked, except every simulation
 * downloads the full-size originals again. Print it so the build log always
 * says which way it went.
 */
{
  const optimized = process.env.NEXT_PUBLIC_OPTIMIZED_MODELS === 'on';
  const label = optimized ? 'ON  (serving models-optimized/)' : 'OFF (serving original models/)';
  // eslint-disable-next-line no-console
  console.log(`\n[build] NEXT_PUBLIC_OPTIMIZED_MODELS = ${label}`);
  if (!optimized && process.env.NODE_ENV === 'production') {
    // eslint-disable-next-line no-console
    console.warn(
      '[build] WARNING: optimized 3D assets are DISABLED for this production build.\n' +
        '[build] Simulations will download the full-size originals (e.g. soil-dryness-detection\n' +
        '[build] is 139 MB instead of 26.5 MB). Set NEXT_PUBLIC_OPTIMIZED_MODELS=on in the build\n' +
        '[build] environment — .env.production, a Docker build arg, or the CI job env.\n',
    );
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  transpilePackages: [
    '@edinnoverse/config',
    '@edinnoverse/ui',
    'blockly',
    '@blockly/field-colour',
    '@blockly/field-multilineinput',
    'meshopt-decoder',
    'webserial-flasher',
    '@tensorflow/tfjs',
    '@tensorflow/tfjs-core',
    '@tensorflow/tfjs-converter',
    '@tensorflow/tfjs-backend-webgl',
    '@tensorflow/tfjs-backend-cpu',
    '@tensorflow/tfjs-backend-webgpu',
    '@tensorflow-models/mobilenet',
    '@tensorflow-models/pose-detection',
    '@tensorflow-models/hand-pose-detection',
    '@mediapipe/hands',
    '@mediapipe/pose',
  ],
  // One `three` instance so DefaultLoadingManager URL rewrites apply to R3F/drei loaders.
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      three: path.resolve(__dirname, 'node_modules/three'),
      /**
       * npm alias `meshopt-decoder` → meshoptimizer@1. Webpack / Next 14 often
       * fails to resolve the package `exports` subpath `./decoder`, so point
       * straight at the worker-backed ESM decoder file.
       */
      'meshopt-decoder/decoder': path.resolve(
        __dirname,
        'node_modules/meshopt-decoder/meshopt_decoder.mjs',
      ),
      /**
       * webserial-flasher only publishes an `import` export. Next 14's webpack
       * resolver does not match that condition, so the package looks missing.
       */
      'webserial-flasher': path.resolve(
        __dirname,
        'node_modules/webserial-flasher/dist/index.js',
      ),
    };
    return config;
  },
  async headers() {
    const modelCache = [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ];
    return [
      { source: '/models/:path*', headers: modelCache },
      { source: '/models-optimized/:path*', headers: modelCache },
      { source: '/cdn-models/:path*', headers: modelCache },
      { source: '/cdn-optimized/:path*', headers: modelCache },
      { source: '/glb-model/models/:path*', headers: modelCache },
      { source: '/glb-model/models-optimized/:path*', headers: modelCache },
      /**
       * Draco + Basis decoders. These were being served `max-age=0`, so every
       * page load re-fetched 1.29 MB of WASM before a single compressed texture
       * or mesh could be decoded — and KTX2Loader spawns a worker per core, each
       * pulling basis_transcoder.wasm (527 KB) again. They are versioned with the
       * three.js release and never change in place, so they cache like models.
       */
      { source: '/basis/:path*', headers: modelCache },
      { source: '/draco/:path*', headers: modelCache },
    ];
  },
  async redirects() {
    return [
      {
        source: '/dashboard',
        destination: '/lms',
        permanent: false,
      },
      {
        source: '/school/lms',
        destination: '/lms',
        permanent: false,
      },
      {
        source: '/school/lms/:path*',
        destination: '/lms/:path*',
        permanent: false,
      },
    ];
  },
  /**
   * DIY GLB/FBX:
   * - App/API URLs: `/models/…` and `/cdn-models/…`
   * - Prefer local `public/glb-model/models/…` when present
   * - Missing locals fall through to CDN (`afterFiles`)
   *
   * Master Assessment diagrams:
   * - `/cdn-master-assessment/…` → CDN `master-assessment/…`
   */
  async rewrites() {
    return {
      beforeFiles: [
        /**
         * Always the CDN `models-optimized/` tree — never a local public file.
         * beforeFiles runs before the filesystem, so this does not fall through
         * to `public/glb-model/models-optimized/`.
         */
        {
          source: '/cdn-optimized/:path*',
          destination: `${modelsCdn}/models-optimized/:path*`,
        },
        /**
         * Re-encoded assets (scripts/optimize-glb-v2.mjs), opt-in via
         * NEXT_PUBLIC_OPTIMIZED_MODELS. Serve from the image when the file is
         * there, otherwise fall through to the CDN — see the matching
         * `/glb-model/models-optimized/` rule in afterFiles, which is what
         * actually reaches S3. Same two-step shape as `/models/` below.
         */
        {
          source: '/models-optimized/:path*',
          destination: '/glb-model/models-optimized/:path*',
        },
        {
          source: '/models/:path*',
          destination: '/glb-model/models/:path*',
        },
        {
          source: '/cdn-models/:path*',
          destination: '/glb-model/models/:path*',
        },
      ],
      afterFiles: [
        /**
         * Optimized assets not present in the image come from the
         * `models-optimized/` prefix on the CDN.
         *
         * This MUST match `/glb-model/models-optimized/…`, not
         * `/models-optimized/…`. beforeFiles already rewrote the incoming path,
         * and afterFiles rules are matched against the rewritten path — so a
         * rule on the original path never fires and every request 404s with
         * Next's HTML error page instead of reaching S3.
         */
        {
          source: '/glb-model/models-optimized/:path*',
          destination: `${modelsCdn}/models-optimized/:path*`,
        },
        {
          source: '/glb-model/models/:path*',
          destination: `${modelsCdn}/models/:path*`,
        },
        {
          source: '/cdn-models/:path*',
          destination: `${modelsCdn}/models/:path*`,
        },
        {
          source: '/models/:path*',
          destination: `${modelsCdn}/models/:path*`,
        },
        {
          source: '/cdn-master-assessment/:path*',
          destination: `${modelsCdn}/master-assessment/:path*`,
        },
        // Legacy plural proxy path
        {
          source: '/cdn-master-assessments/:path*',
          destination: `${modelsCdn}/master-assessment/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
