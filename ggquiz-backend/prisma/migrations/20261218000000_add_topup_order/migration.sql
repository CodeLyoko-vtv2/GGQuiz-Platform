-- CreateTable
CREATE TABLE "TopUpOrder" (
    "id" SERIAL NOT NULL,
    "orderCode" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "packageCode" TEXT NOT NULL,
    "amountVnd" INTEGER NOT NULL,
    "coins" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "sepayTxId" TEXT,
    "referenceCode" TEXT,
    "rawPayload" JSONB,
    "paidAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TopUpOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TopUpOrder_orderCode_key" ON "TopUpOrder"("orderCode");

-- CreateIndex
CREATE UNIQUE INDEX "TopUpOrder_sepayTxId_key" ON "TopUpOrder"("sepayTxId");

-- CreateIndex
CREATE INDEX "TopUpOrder_userId_idx" ON "TopUpOrder"("userId");

-- CreateIndex
CREATE INDEX "TopUpOrder_status_idx" ON "TopUpOrder"("status");

-- AddForeignKey
ALTER TABLE "TopUpOrder" ADD CONSTRAINT "TopUpOrder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

