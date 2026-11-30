CREATE TABLE `sales` (
	`id` int AUTO_INCREMENT NOT NULL,
	`saleDate` date NOT NULL,
	`amountCents` int NOT NULL,
	`customerName` varchar(160) NOT NULL,
	`paymentMethod` enum('pix','debit','credit','cash') NOT NULL,
	`status` enum('pending','confirmed') NOT NULL DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sales_id` PRIMARY KEY(`id`)
);
