/**
 * Server-only validated environment configuration.
 * Never import this file in client components.
 */

export interface ServerEnv {
  DATABASE_URL: string;
  AUTH_SECRET: string;
  ENCRYPTION_SECRET: string;
  GEMINI_API_KEY: string;
  GOOGLE_SEARCH_API_KEY: string;
  GOOGLE_SEARCH_ENGINE_ID: string;
  APP_URL: string;
  IS_PRODUCTION: boolean;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  STRIPE_SECRET_KEY: string;
  STRIPE_PUBLISHABLE_KEY: string;
  STRIPE_WEBHOOK_SECRET: string;
}

export function getServerEnv(): ServerEnv {
  return {
    DATABASE_URL: process.env.DATABASE_URL || "mysql://root:password@localhost:3306/aureli_ai",
    AUTH_SECRET: process.env.AUTH_SECRET || "aureli_default_auth_secret_783bff_replace_in_prod",
    ENCRYPTION_SECRET: process.env.ENCRYPTION_SECRET || "e9a2f7c4b1d38e652a90f14c8d7e63b2a5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0",
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
    GOOGLE_SEARCH_API_KEY: process.env.GOOGLE_SEARCH_API_KEY || "",
    GOOGLE_SEARCH_ENGINE_ID: process.env.GOOGLE_SEARCH_ENGINE_ID || "",
    APP_URL: process.env.APP_URL || "http://localhost:3001",
    IS_PRODUCTION: process.env.NODE_ENV === "production",
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_U3vgX8jGPe8Nxs",
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || "rzp_test_secret_U3vgX8jGPe8Nxs",
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || "",
    STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || "",
  };
}
