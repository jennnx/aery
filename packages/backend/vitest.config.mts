import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'edge-runtime',
    server: { deps: { inline: ['convex-test'] } },
    env: {
      // Required environment variables for tests
      STRIPE_SECRET_KEY: 'sk_test_fake',
      STRIPE_WEBHOOK_SECRET: 'whsec_fake',
      STRIPE_PRICE_LAUNCH_MONTH: 'price_fake_launch_month',
      STRIPE_PRICE_LAUNCH_YEAR: 'price_fake_launch_year',
      STRIPE_PRICE_PRO_MONTH: 'price_fake_pro_month',
      STRIPE_PRICE_PRO_YEAR: 'price_fake_pro_year',
      STRIPE_PRICE_SCALE_MONTH: 'price_fake_scale_month',
      STRIPE_PRICE_SCALE_YEAR: 'price_fake_scale_year',
      PRO_FIFTY_OFF_COUPON: 'fake_coupon',
      OPENROUTER_API_KEY: 'fake_openrouter_key',
      EXA_API_KEY: 'fake_exa_key',
      OPENAI_API_KEY: 'fake_openai_key',
      PEXELS_API_KEY: 'fake_pexels_key',
      HUBSPOT_CLIENT_ID: 'fake_hubspot_client_id',
      HUBSPOT_CLIENT_SECRET: 'fake_hubspot_client_secret',
      HUBSPOT_REDIRECT_URI: 'http://localhost:3000/hubspot/callback',
      PIPEDRIVE_CLIENT_ID: 'fake_pipedrive_client_id',
      PIPEDRIVE_CLIENT_SECRET: 'fake_pipedrive_client_secret',
      PIPEDRIVE_REDIRECT_URI: 'http://localhost:3000/pipedrive/callback',
      QUIZ_RUNTIME_ORIGIN: 'http://localhost:5174',
      AUTH_SECRET: 'fake_auth_secret',
    },
  },
});
