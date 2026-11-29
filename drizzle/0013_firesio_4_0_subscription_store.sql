ALTER TABLE `shop_subscriptions` ADD `store` text DEFAULT 'shopify' NOT NULL;--> statement-breakpoint
ALTER TABLE `shop_subscriptions` ADD `environment` text DEFAULT 'production' NOT NULL;--> statement-breakpoint
ALTER TABLE `shop_subscriptions` ADD `store_state` text;--> statement-breakpoint
ALTER TABLE `shop_subscriptions` ADD `state` text;