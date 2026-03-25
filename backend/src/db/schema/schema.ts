import { pgTable, text, timestamp, integer, uuid, boolean, jsonb, real } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { user } from './auth-schema.js';

export const heroes = pgTable('heroes', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  class: text('class').notNull(),
  rarity: text('rarity').notNull(),
  baseHp: integer('base_hp').notNull(),
  baseAttack: integer('base_attack').notNull(),
  baseDefense: integer('base_defense').notNull(),
  baseSpeed: integer('base_speed').notNull(),
  abilityName: text('ability_name').notNull(),
  abilityDescription: text('ability_description').notNull(),
  abilityDamageMultiplier: real('ability_damage_multiplier').notNull(),
  imageUrl: text('image_url').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const playerHeroes = pgTable('player_heroes', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  heroId: uuid('hero_id').notNull().references(() => heroes.id, { onDelete: 'cascade' }),
  level: integer('level').notNull().default(1),
  experience: integer('experience').notNull().default(0),
  currentHp: integer('current_hp').notNull(),
  isInParty: boolean('is_in_party').notNull().default(false),
  partySlot: integer('party_slot'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const playerHeroesRelations = relations(playerHeroes, ({ one }) => ({
  hero: one(heroes, {
    fields: [playerHeroes.heroId],
    references: [heroes.id],
  }),
}));

export const dungeons = pgTable('dungeons', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  difficulty: text('difficulty').notNull(),
  minLevel: integer('min_level').notNull(),
  floors: integer('floors').notNull(),
  bossName: text('boss_name').notNull(),
  bossHp: integer('boss_hp').notNull(),
  bossAttack: integer('boss_attack').notNull(),
  bossDefense: integer('boss_defense').notNull(),
  bossImageUrl: text('boss_image_url').notNull(),
  rewardGold: integer('reward_gold').notNull(),
  rewardGems: integer('reward_gems').notNull(),
  rewardExperience: integer('reward_experience').notNull(),
  imageUrl: text('image_url').notNull(),
  isLocked: boolean('is_locked').notNull().default(false),
  unlockLevel: integer('unlock_level').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const battles = pgTable('battles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  dungeonId: uuid('dungeon_id').notNull().references(() => dungeons.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('in_progress'),
  currentFloor: integer('current_floor').notNull().default(1),
  heroStates: jsonb('hero_states').notNull().default([]),
  enemyStates: jsonb('enemy_states').notNull().default([]),
  turnLog: jsonb('turn_log').notNull().default([]),
  goldEarned: integer('gold_earned').notNull().default(0),
  gemsEarned: integer('gems_earned').notNull().default(0),
  experienceEarned: integer('experience_earned').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const playerProgress = pgTable('player_progress', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().unique().references(() => user.id, { onDelete: 'cascade' }),
  gold: integer('gold').notNull().default(500),
  gems: integer('gems').notNull().default(50),
  totalLevel: integer('total_level').notNull().default(1),
  dungeonsCompleted: integer('dungeons_completed').notNull().default(0),
  battlesWon: integer('battles_won').notNull().default(0),
  battlesLost: integer('battles_lost').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const shopItems = pgTable('shop_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  type: text('type').notNull(),
  costGold: integer('cost_gold'),
  costGems: integer('cost_gems'),
  value: integer('value'),
  imageUrl: text('image_url').notNull(),
  rarity: text('rarity').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const purchases = pgTable('purchases', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  shopItemId: uuid('shop_item_id').notNull().references(() => shopItems.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
