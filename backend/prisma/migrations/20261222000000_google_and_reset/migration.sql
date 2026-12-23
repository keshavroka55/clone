ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL, ADD COLUMN "googleId" TEXT, ADD COLUMN "resetTokenHash" TEXT, ADD COLUMN "resetTokenExpiry" TIMESTAMP(3);
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");
CREATE UNIQUE INDEX "users_resetTokenHash_key" ON "users"("resetTokenHash");
