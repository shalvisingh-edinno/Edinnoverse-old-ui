import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const schoolWebRoot = path.resolve(__dirname, '../school-web');
const schoolWebSrc = path.resolve(schoolWebRoot, 'src');

function sameDir(left, right) {
  return left.replace(/\\/g, '/').toLowerCase().startsWith(right.replace(/\\/g, '/').toLowerCase());
}

/** Student app origin. Blockly images and sprites live in that app's public folder. */
function schoolWebOrigin() {
  const configured = process.env.NEXT_PUBLIC_SCHOOL_WEB_URL?.trim().replace(/\/$/, '');
  if (configured) return configured;
  if (process.env.NODE_ENV !== 'production') return 'http://127.0.0.1:3000';
  const protocol = process.env.NEXT_PUBLIC_PROTOCOL || 'https';
  const subdomain = process.env.NEXT_PUBLIC_SCHOOL_SUBDOMAIN || 'school';
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'edinnoverse.com';
  return `${protocol}://${subdomain}.${root}`;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    externalDir: true,
  },
  transpilePackages: [
    '@edinnoverse/config',
    '@edinnoverse/ui',
    'blockly',
    '@blockly/field-colour',
    '@blockly/field-multilineinput',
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
  webpack(config) {
    config.resolve.alias['@'] = path.resolve(__dirname, 'src');
    config.resolve.alias['webserial-flasher'] = path.resolve(
      schoolWebRoot,
      'node_modules/webserial-flasher/dist/index.js',
    );
    config.resolve.modules = [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(schoolWebRoot, 'node_modules'),
      'node_modules',
    ];
    config.plugins.push({
      apply(compiler) {
        compiler.hooks.normalModuleFactory.tap('SchoolWebSrcAlias', (nmf) => {
          nmf.hooks.beforeResolve.tap('SchoolWebSrcAlias', (resolveData) => {
            if (!resolveData?.request?.startsWith('@/')) return;
            if (!sameDir(resolveData.context || '', schoolWebSrc)) return;
            resolveData.request = path.join(schoolWebSrc, resolveData.request.slice(2));
          });
        });
      },
    });
    return config;
  },
  async rewrites() {
    const origin = schoolWebOrigin();
    const proxy = (folder) => ({
      source: `/${folder}/:path*`,
      destination: `${origin}/${folder}/:path*`,
    });
    return [proxy('sprites'), proxy('boards'), proxy('blockycode')];
  },
};
export default nextConfig;
