CREATE TABLE `chat_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`reset_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `chat_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thread_id` text NOT NULL,
	`sender` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	`client_id` text NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `chat_threads`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `messages_thread` ON `chat_messages` (`thread_id`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `message_request` ON `chat_messages` (`thread_id`,`client_id`);--> statement-breakpoint
CREATE TABLE `studio_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `chat_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`visitor_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text DEFAULT '' NOT NULL,
	`subject` text NOT NULL,
	`context` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`admin_seen_id` integer DEFAULT 0 NOT NULL,
	`visitor_seen_id` integer DEFAULT 0 NOT NULL,
	`request_key` text NOT NULL,
	FOREIGN KEY (`visitor_id`) REFERENCES `chat_visitors`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `threads_visitor` ON `chat_threads` (`visitor_id`);--> statement-breakpoint
CREATE INDEX `threads_updated` ON `chat_threads` (`updated_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `thread_request` ON `chat_threads` (`visitor_id`,`request_key`);--> statement-breakpoint
CREATE TABLE `chat_visitors` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chat_visitors_token_hash_unique` ON `chat_visitors` (`token_hash`);