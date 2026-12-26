CREATE TABLE "profile_photo" (
	"user_id" text PRIMARY KEY NOT NULL,
	"mime" text NOT NULL,
	"data" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tree_invite" (
	"id" text PRIMARY KEY NOT NULL,
	"tree_id" text NOT NULL,
	"person_id" text NOT NULL,
	"created_by" text NOT NULL,
	"kind" text NOT NULL,
	"token_hash" text,
	"invitee_id" text,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tree_invite_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "tree_member" (
	"id" text PRIMARY KEY NOT NULL,
	"tree_id" text NOT NULL,
	"user_id" text NOT NULL,
	"person_id" text NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "birth_date" date;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "school" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "profile_photo" ADD CONSTRAINT "profile_photo_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_invite" ADD CONSTRAINT "tree_invite_tree_id_tree_id_fk" FOREIGN KEY ("tree_id") REFERENCES "public"."tree"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_invite" ADD CONSTRAINT "tree_invite_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_invite" ADD CONSTRAINT "tree_invite_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_invite" ADD CONSTRAINT "tree_invite_invitee_id_user_id_fk" FOREIGN KEY ("invitee_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_member" ADD CONSTRAINT "tree_member_tree_id_tree_id_fk" FOREIGN KEY ("tree_id") REFERENCES "public"."tree"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_member" ADD CONSTRAINT "tree_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_member" ADD CONSTRAINT "tree_member_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tree_invite_person_idx" ON "tree_invite" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "tree_invite_invitee_idx" ON "tree_invite" USING btree ("invitee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tree_member_tree_user_idx" ON "tree_member" USING btree ("tree_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tree_member_person_idx" ON "tree_member" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "tree_member_user_idx" ON "tree_member" USING btree ("user_id");