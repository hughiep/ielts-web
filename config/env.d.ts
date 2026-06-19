declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_APP_URL: string

    NEXT_PUBLIC_API_BASE_URL: string

    GOOGLE_CLIENT_ID: string
    GOOGLE_CLIENT_SECRET: string
    JWT_SECRET: string
    DATABASE_PATH: string
    READING_DATA_DIR: string
  }
}
