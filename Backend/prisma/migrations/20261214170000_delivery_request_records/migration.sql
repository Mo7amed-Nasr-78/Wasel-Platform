ALTER TABLE `Shipment`
  MODIFY `status` ENUM(
    'PENDING',
    'IN_PROGRESS',
    'IN_TRANSIT',
    'DELIVERY_REQUESTED',
    'DELAYED',
    'DELIVERED',
    'CANCELLED',
    'SUSPENDED'
  ) NOT NULL DEFAULT 'PENDING';

CREATE TABLE `DeliveryRequest` (
  `id` VARCHAR(191) NOT NULL,
  `shipmentId` VARCHAR(191) NOT NULL,
  `driverId` VARCHAR(191) NOT NULL,
  `ownerId` VARCHAR(191) NOT NULL,
  `status` ENUM('PENDING', 'CONFIRMED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `proofUrl` LONGTEXT NULL,
  `note` TEXT NULL,
  `rejectReason` TEXT NULL,
  `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reviewedAt` DATETIME(3) NULL,
  `pendingShipmentId` VARCHAR(191) NULL,
  UNIQUE INDEX `DeliveryRequest_pendingShipmentId_key` (`pendingShipmentId`),
  INDEX `DeliveryRequest_shipmentId_status_idx` (`shipmentId`, `status`),
  INDEX `DeliveryRequest_ownerId_status_idx` (`ownerId`, `status`),
  PRIMARY KEY (`id`),
  CONSTRAINT `DeliveryRequest_shipmentId_fkey`
    FOREIGN KEY (`shipmentId`) REFERENCES `Shipment` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DeliveryRequest_driverId_fkey`
    FOREIGN KEY (`driverId`) REFERENCES `Driver` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `DeliveryRequest_ownerId_fkey`
    FOREIGN KEY (`ownerId`) REFERENCES `User` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `DeliveryRequest` (
  `id`,
  `shipmentId`,
  `driverId`,
  `ownerId`,
  `status`,
  `requestedAt`,
  `reviewedAt`,
  `pendingShipmentId`
)
SELECT
  UUID(),
  `Shipment`.`id`,
  `Shipment`.`assignedDriverId`,
  `Company`.`userId`,
  CASE
    WHEN `Shipment`.`status` = 'DELIVERED' THEN 'CONFIRMED'
    ELSE 'PENDING'
  END,
  `Shipment`.`deliveryRequestedAt`,
  CASE
    WHEN `Shipment`.`status` = 'DELIVERED' THEN `Shipment`.`updatedAt`
    ELSE NULL
  END,
  CASE
    WHEN `Shipment`.`status` = 'DELIVERED' THEN NULL
    ELSE `Shipment`.`id`
  END
FROM `Shipment`
INNER JOIN `Company` ON `Company`.`id` = `Shipment`.`companyId`
WHERE `Shipment`.`deliveryRequestedAt` IS NOT NULL;

UPDATE `Shipment`
SET `status` = 'DELIVERY_REQUESTED'
WHERE `deliveryRequestedAt` IS NOT NULL
  AND `status` <> 'DELIVERED';

ALTER TABLE `Transaction`
  ADD COLUMN `deliveryRequestId` VARCHAR(191) NULL,
  ADD INDEX `Transaction_deliveryRequestId_idx` (`deliveryRequestId`),
  ADD CONSTRAINT `Transaction_deliveryRequestId_fkey`
    FOREIGN KEY (`deliveryRequestId`) REFERENCES `DeliveryRequest` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `Shipment`
  DROP COLUMN `deliveryRequestedAt`;
