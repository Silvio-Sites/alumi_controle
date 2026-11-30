CREATE TABLE `monthClosures` (
	`id` int AUTO_INCREMENT NOT NULL,
	`month` varchar(7) NOT NULL,
	`totalCents` int NOT NULL,
	`saleCount` int NOT NULL,
	`closedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `monthClosures_id` PRIMARY KEY(`id`),
	CONSTRAINT `monthClosures_month_unique` UNIQUE(`month`)
);
