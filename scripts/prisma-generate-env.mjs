import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://");

const schemaFlag = isPostgres
  ? " --schema=prisma/schema.postgresql.prisma"
  : "";

console.log(
  `[prisma-generate-env] Generating Prisma Client for ${
    isPostgres ? "PostgreSQL (prisma/schema.postgresql.prisma)" : "SQLite (prisma/schema.prisma)"
  }`
);

execSync(`npx prisma generate${schemaFlag}`, { stdio: "inherit" });
