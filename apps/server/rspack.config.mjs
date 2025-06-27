import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@rspack/cli';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  target: 'node',
  entry: {
    server: './src/server.ts',
  },
  output: {
    path: resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: {
      keep: /types\.d\.ts$/, // Keep the generated types file
    },
    module: true,
    library: {
      type: 'module',
    },
  },
  externalsType: 'node-commonjs',
  externals: {
    // External Node.js modules that shouldn't be bundled
    prisma: 'prisma',
    '@prisma/client': '@prisma/client',
    bullmq: 'bullmq',
    ioredis: 'ioredis',
    pino: 'pino',
    'pino-pretty': 'pino-pretty',
    resend: 'resend',
  },
  experiments: {
    outputModule: true,
  },
  resolve: {
    extensions: ['.ts', '.js', '.mts', '.mjs', '.json'],
    tsConfig: resolve(__dirname, 'tsconfig.json'),
    alias: {
      $: resolve(__dirname, 'src'),
    },
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        exclude: /node_modules/,
        use: {
          loader: 'builtin:swc-loader',
          options: {
            jsc: {
              parser: {
                syntax: 'typescript',
                decorators: true,
              },
              transform: {
                decoratorMetadata: true,
              },
            },
            env: {
              targets: {
                node: '22',
              },
            },
            module: {
              type: 'es6',
            },
          },
        },
        type: 'javascript/auto',
      },
    ],
  },
  devServer: {
    hot: true,
    port: 3001,
    static: false,
  },
  optimization: {
    minimize: false,
  },
  devtool: 'source-map',
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
});
