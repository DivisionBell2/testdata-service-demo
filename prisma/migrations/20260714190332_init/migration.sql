-- CreateEnum
CREATE TYPE "Env" AS ENUM ('staging', 'demo');

-- CreateTable
CREATE TABLE "fixtures" (
    "id" SERIAL NOT NULL,
    "kind" TEXT NOT NULL,
    "env" "Env" NOT NULL,
    "payload" JSONB NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fixtures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" SERIAL NOT NULL,
    "kind" TEXT,
    "env" "Env" NOT NULL,
    "payload" JSONB,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);
