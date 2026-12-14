ALTER TABLE `Wallet`
  ADD COLUMN `availableBalance` DECIMAL(19, 4) NOT NULL DEFAULT 0,
  ADD COLUMN `pendingBalance` DECIMAL(19, 4) NOT NULL DEFAULT 0;

UPDATE `Wallet`
SET `availableBalance` = `balance`;

ALTER TABLE `Shipment`
  ADD COLUMN `deliveryRequestedAt` DATETIME(3) NULL;

ALTER TABLE `Invoice`
  ADD COLUMN `stripeTransferId` VARCHAR(191) NULL;

CREATE UNIQUE INDEX `Invoice_stripeTransferId_key`
  ON `Invoice`(`stripeTransferId`);
