import type { FastifyRequest, FastifyReply } from 'fastify';
import { eq, and, isNull, isNotNull, inArray } from 'drizzle-orm';
import type { App } from '../index.js';
import * as schema from '../db/schema/schema.js';

interface PlayerHero {
  id: string;
  userId: string;
  heroId: string;
  level: number;
  experience: number;
  currentHp: number;
  isInParty: boolean;
  partySlot: number | null;
  createdAt: Date;
  hero: {
    id: string;
    name: string;
    class: string;
    rarity: string;
    baseHp: number;
    baseAttack: number;
    baseDefense: number;
    baseSpeed: number;
    abilityName: string;
    abilityDescription: string;
    abilityDamageMultiplier: number;
    imageUrl: string;
    createdAt: Date;
  };
}

interface HeroState {
  heroId: string;
  name: string;
  currentHp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  imageUrl: string;
  abilityName: string;
  abilityDamageMultiplier: number;
}

interface EnemyState {
  name: string;
  currentHp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  imageUrl: string;
}

interface TurnLogEntry {
  message: string;
  type: string;
}

interface Battle {
  id: string;
  userId: string;
  dungeonId: string;
  status: string;
  currentFloor: number;
  heroStates: HeroState[];
  enemyStates: EnemyState[];
  turnLog: TurnLogEntry[];
  goldEarned: number;
  gemsEarned: number;
  experienceEarned: number;
  createdAt: Date;
  updatedAt: Date;
}

async function ensurePlayerSetup(app: App, userId: string): Promise<void> {
  app.logger.info({ userId }, 'Ensuring player setup');

  // Check if player_progress exists
  const existingProgress = await app.db.query.playerProgress.findFirst({
    where: eq(schema.playerProgress.userId, userId),
  });

  if (!existingProgress) {
    app.logger.info({ userId }, 'Creating initial player progress');
    await app.db.insert(schema.playerProgress).values({
      userId,
      gold: 500,
      gems: 50,
      totalLevel: 1,
      dungeonsCompleted: 0,
      battlesWon: 0,
      battlesLost: 0,
    });
  }

  // Check if player has heroes
  const playerHeroes = await app.db.query.playerHeroes.findMany({
    where: eq(schema.playerHeroes.userId, userId),
  });

  if (playerHeroes.length === 0) {
    app.logger.info({ userId }, 'Creating initial starter heroes');
    const heroes = await app.db.query.heroes.findMany({
      where: inArray(schema.heroes.name, ['Iron Warrior', 'Forest Archer']),
    });

    if (heroes.length === 2) {
      const [ironWarrior, forestArcher] = heroes;
      await app.db.insert(schema.playerHeroes).values([
        {
          userId,
          heroId: ironWarrior.id,
          level: 1,
          experience: 0,
          currentHp: ironWarrior.baseHp,
          isInParty: true,
          partySlot: 1,
        },
        {
          userId,
          heroId: forestArcher.id,
          level: 1,
          experience: 0,
          currentHp: forestArcher.baseHp,
          isInParty: true,
          partySlot: 2,
        },
      ]);
    }
  }
}

export function registerGameRoutes(app: App) {
  // GET /api/heroes - Get all heroes
  app.fastify.get('/api/heroes', {
    schema: {
      description: 'Get all available heroes',
      tags: ['heroes'],
      response: {
        200: {
          type: 'object',
          properties: {
            heroes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  class: { type: 'string' },
                  rarity: { type: 'string' },
                  baseHp: { type: 'number' },
                  baseAttack: { type: 'number' },
                  baseDefense: { type: 'number' },
                  baseSpeed: { type: 'number' },
                  abilityName: { type: 'string' },
                  abilityDescription: { type: 'string' },
                  abilityDamageMultiplier: { type: 'number' },
                  imageUrl: { type: 'string' },
                  createdAt: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
        },
      },
    },
  }, async () => {
    app.logger.info('Fetching all heroes');
    const heroes = await app.db.select().from(schema.heroes);
    app.logger.info({ heroCount: heroes.length }, 'Heroes fetched');
    return { heroes };
  });

  // GET /api/player/heroes - Get player's heroes (auth required)
  app.fastify.get('/api/player/heroes', {
    schema: {
      description: 'Get current player heroes',
      tags: ['player', 'heroes'],
      response: {
        200: {
          type: 'object',
          properties: {
            heroes: {
              type: 'array',
              items: { type: 'object' },
            },
          },
        },
        401: {
          type: 'object',
          properties: { error: { type: 'string' } },
        },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const requireAuth = app.requireAuth();
    const session = await requireAuth(request, reply);
    if (!session) return;

    const userId = session.user.id;
    app.logger.info({ userId }, 'Fetching player heroes');

    await ensurePlayerSetup(app, userId);

    const playerHeroes = await app.db.query.playerHeroes.findMany({
      where: eq(schema.playerHeroes.userId, userId),
      with: { hero: true },
    });

    app.logger.info({ userId, heroCount: playerHeroes.length }, 'Player heroes fetched');
    return { heroes: playerHeroes };
  });

  // PUT /api/player/heroes/:id/party - Update hero party status (auth required)
  app.fastify.put<{ Params: { id: string }; Body: { isInParty: boolean; partySlot?: number } }>(
    '/api/player/heroes/:id/party',
    {
      schema: {
        description: 'Update hero party status',
        tags: ['player', 'heroes'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['isInParty'],
          properties: {
            isInParty: { type: 'boolean' },
            partySlot: { type: 'integer', minimum: 1, maximum: 3 },
          },
        },
        response: {
          200: { type: 'object' },
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { id: string }; Body: { isInParty: boolean; partySlot?: number } }>, reply: FastifyReply) => {
      const requireAuth = app.requireAuth();
      const session = await requireAuth(request, reply);
      if (!session) return;

      const userId = session.user.id;
      const { id } = request.params;
      const { isInParty, partySlot } = request.body;

      app.logger.info({ userId, heroId: id, isInParty, partySlot }, 'Updating hero party status');

      await ensurePlayerSetup(app, userId);

      // Verify ownership
      const playerHero = await app.db.query.playerHeroes.findFirst({
        where: and(eq(schema.playerHeroes.id, id), eq(schema.playerHeroes.userId, userId)),
        with: { hero: true },
      });

      if (!playerHero) {
        app.logger.warn({ userId, heroId: id }, 'Player hero not found or ownership mismatch');
        return reply.status(404).send({ error: 'Hero not found' });
      }

      // If adding to party with a slot, clear any existing hero in that slot
      if (isInParty && partySlot) {
        await app.db
          .update(schema.playerHeroes)
          .set({ isInParty: false, partySlot: null })
          .where(
            and(
              eq(schema.playerHeroes.userId, userId),
              eq(schema.playerHeroes.partySlot, partySlot),
              isNotNull(schema.playerHeroes.partySlot),
            ),
          );
      }

      // Update the target hero
      const updateData: any = { isInParty };
      if (!isInParty) {
        updateData.partySlot = null;
      } else if (partySlot) {
        updateData.partySlot = partySlot;
      }

      await app.db
        .update(schema.playerHeroes)
        .set(updateData)
        .where(eq(schema.playerHeroes.id, id));

      const updated = await app.db.query.playerHeroes.findFirst({
        where: eq(schema.playerHeroes.id, id),
        with: { hero: true },
      });

      app.logger.info({ userId, heroId: id, isInParty }, 'Hero party status updated');
      return updated;
    },
  );

  // GET /api/dungeons - Get all dungeons
  app.fastify.get('/api/dungeons', {
    schema: {
      description: 'Get all dungeons',
      tags: ['dungeons'],
      response: {
        200: {
          type: 'object',
          properties: {
            dungeons: {
              type: 'array',
              items: { type: 'object' },
            },
          },
        },
      },
    },
  }, async () => {
    app.logger.info('Fetching all dungeons');
    const dungeons = await app.db.select().from(schema.dungeons).orderBy(schema.dungeons.unlockLevel);
    app.logger.info({ dungeonCount: dungeons.length }, 'Dungeons fetched');
    return { dungeons };
  });

  // GET /api/dungeons/:id - Get single dungeon
  app.fastify.get<{ Params: { id: string } }>(
    '/api/dungeons/:id',
    {
      schema: {
        description: 'Get a dungeon by ID',
        tags: ['dungeons'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          200: { type: 'object' },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;
      app.logger.info({ dungeonId: id }, 'Fetching dungeon');

      const dungeon = await app.db.query.dungeons.findFirst({
        where: eq(schema.dungeons.id, id),
      });

      if (!dungeon) {
        app.logger.warn({ dungeonId: id }, 'Dungeon not found');
        return reply.status(404).send({ error: 'Dungeon not found' });
      }

      app.logger.info({ dungeonId: id }, 'Dungeon fetched');
      return dungeon;
    },
  );

  // POST /api/battles - Create a new battle
  app.fastify.post<{ Body: { dungeonId: string } }>(
    '/api/battles',
    {
      schema: {
        description: 'Start a new battle',
        tags: ['battles'],
        body: {
          type: 'object',
          required: ['dungeonId'],
          properties: {
            dungeonId: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          201: { type: 'object' },
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request: FastifyRequest<{ Body: { dungeonId: string } }>, reply: FastifyReply) => {
      const requireAuth = app.requireAuth();
      const session = await requireAuth(request, reply);
      if (!session) return;

      const userId = session.user.id;
      const { dungeonId } = request.body;

      app.logger.info({ userId, dungeonId }, 'Creating new battle');

      await ensurePlayerSetup(app, userId);

      // Load dungeon
      const dungeon = await app.db.query.dungeons.findFirst({
        where: eq(schema.dungeons.id, dungeonId),
      });

      if (!dungeon) {
        app.logger.warn({ dungeonId }, 'Dungeon not found');
        return reply.status(404).send({ error: 'Dungeon not found' });
      }

      // Load player's party heroes
      const partyHeroes = await app.db.query.playerHeroes.findMany({
        where: and(eq(schema.playerHeroes.userId, userId), eq(schema.playerHeroes.isInParty, true)),
        with: { hero: true },
        orderBy: schema.playerHeroes.partySlot,
      });

      if (partyHeroes.length === 0) {
        app.logger.warn({ userId }, 'No heroes in party');
        return reply.status(400).send({ error: 'No heroes in party' });
      }

      // Build hero states with scaled stats
      const heroStates: HeroState[] = partyHeroes.map((ph) => {
        const hero = ph.hero as any;
        const scaleFactor = 1 + (ph.level - 1) * 0.1;
        return {
          heroId: ph.id,
          name: hero.name,
          currentHp: Math.round(hero.baseHp * scaleFactor),
          maxHp: Math.round(hero.baseHp * scaleFactor),
          attack: Math.round(hero.baseAttack * scaleFactor),
          defense: Math.round(hero.baseDefense * scaleFactor),
          speed: Math.round(hero.baseSpeed * scaleFactor),
          imageUrl: hero.imageUrl,
          abilityName: hero.abilityName,
          abilityDamageMultiplier: hero.abilityDamageMultiplier,
        };
      });

      // Generate floor 1 enemies based on difficulty
      const enemyStates = generateEnemies(dungeon.difficulty, 1);

      // Create battle
      const [battle] = await app.db
        .insert(schema.battles)
        .values({
          userId,
          dungeonId,
          status: 'in_progress',
          currentFloor: 1,
          heroStates: heroStates as any,
          enemyStates: enemyStates as any,
          turnLog: [],
        })
        .returning();

      app.logger.info({ userId, battleId: battle.id, dungeonId }, 'Battle created');
      reply.status(201);
      return battle;
    },
  );

  // GET /api/battles/:id - Get battle details
  app.fastify.get<{ Params: { id: string } }>(
    '/api/battles/:id',
    {
      schema: {
        description: 'Get battle details',
        tags: ['battles'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          200: { type: 'object' },
          401: { type: 'object', properties: { error: { type: 'string' } } },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const requireAuth = app.requireAuth();
      const session = await requireAuth(request, reply);
      if (!session) return;

      const userId = session.user.id;
      const { id } = request.params;

      app.logger.info({ userId, battleId: id }, 'Fetching battle');

      await ensurePlayerSetup(app, userId);

      const battle = await app.db.query.battles.findFirst({
        where: and(eq(schema.battles.id, id), eq(schema.battles.userId, userId)),
      });

      if (!battle) {
        app.logger.warn({ userId, battleId: id }, 'Battle not found');
        return reply.status(404).send({ error: 'Battle not found' });
      }

      app.logger.info({ userId, battleId: id }, 'Battle fetched');
      return battle;
    },
  );

  // POST /api/battles/:id/action - Perform battle action
  app.fastify.post<{ Params: { id: string }; Body: { actionType: string; heroId: string; targetIndex?: number } }>(
    '/api/battles/:id/action',
    {
      schema: {
        description: 'Perform a battle action',
        tags: ['battles'],
        params: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string', format: 'uuid' },
          },
        },
        body: {
          type: 'object',
          required: ['actionType', 'heroId'],
          properties: {
            actionType: { type: 'string', enum: ['attack', 'ability', 'flee'] },
            heroId: { type: 'string' },
            targetIndex: { type: 'integer' },
          },
        },
        response: {
          200: { type: 'object' },
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (
      request: FastifyRequest<{ Params: { id: string }; Body: { actionType: string; heroId: string; targetIndex?: number } }>,
      reply: FastifyReply,
    ) => {
      const requireAuth = app.requireAuth();
      const session = await requireAuth(request, reply);
      if (!session) return;

      const userId = session.user.id;
      const { id } = request.params;
      const { actionType, heroId, targetIndex } = request.body;

      app.logger.info({ userId, battleId: id, actionType, heroId }, 'Processing battle action');

      await ensurePlayerSetup(app, userId);

      // Load battle
      let battle = await app.db.query.battles.findFirst({
        where: and(eq(schema.battles.id, id), eq(schema.battles.userId, userId)),
      });

      if (!battle) {
        app.logger.warn({ userId, battleId: id }, 'Battle not found');
        return reply.status(404).send({ error: 'Battle not found' });
      }

      if (battle.status !== 'in_progress') {
        app.logger.warn({ userId, battleId: id, status: battle.status }, 'Battle is not in progress');
        return reply.status(400).send({ error: 'Battle is not in progress' });
      }

      // Parse states
      let heroStates = Array.isArray(battle.heroStates) ? battle.heroStates : JSON.parse(JSON.stringify(battle.heroStates));
      let enemyStates = Array.isArray(battle.enemyStates) ? battle.enemyStates : JSON.parse(JSON.stringify(battle.enemyStates));
      let turnLog = Array.isArray(battle.turnLog) ? battle.turnLog : JSON.parse(JSON.stringify(battle.turnLog));

      // Process player action
      if (actionType === 'flee') {
        app.logger.info({ userId, battleId: id }, 'Player fled from battle');
        turnLog.push({ message: 'Your party fled from battle!', type: 'flee' });
        battle.status = 'defeat';
        const progress = await app.db.query.playerProgress.findFirst({
          where: eq(schema.playerProgress.userId, userId),
        });
        if (progress) {
          await app.db
            .update(schema.playerProgress)
            .set({ battlesLost: progress.battlesLost + 1, updatedAt: new Date() })
            .where(eq(schema.playerProgress.userId, userId));
        }
      } else {
        // Attack or ability
        const hero = heroStates.find((h: HeroState) => h.heroId === heroId);
        if (!hero) {
          app.logger.warn({ userId, battleId: id, heroId }, 'Hero not found in battle');
          return reply.status(400).send({ error: 'Hero not found' });
        }

        if (hero.currentHp <= 0) {
          app.logger.warn({ userId, battleId: id, heroId }, 'Hero is defeated');
          return reply.status(400).send({ error: 'Hero is defeated' });
        }

        const livingEnemies = enemyStates.filter((e: EnemyState) => e.currentHp > 0);
        if (livingEnemies.length === 0) {
          app.logger.warn({ userId, battleId: id }, 'No living enemies');
          return reply.status(400).send({ error: 'No living enemies' });
        }

        // Select target
        let target = livingEnemies[0];
        if (targetIndex !== undefined && targetIndex >= 0 && targetIndex < livingEnemies.length) {
          target = livingEnemies[targetIndex];
        } else {
          target = livingEnemies[Math.floor(Math.random() * livingEnemies.length)];
        }

        let damage = 0;
        if (actionType === 'attack') {
          damage = calculateAttackDamage(hero, target);
          target.currentHp = Math.max(0, target.currentHp - damage);
          turnLog.push({ message: `${hero.name} attacks ${target.name} for ${damage} damage!`, type: 'attack' });
        } else if (actionType === 'ability') {
          damage = calculateAbilityDamage(hero, target);
          target.currentHp = Math.max(0, target.currentHp - damage);
          turnLog.push({
            message: `${hero.name} uses ${hero.abilityName} on ${target.name} for ${damage} damage!`,
            type: 'ability',
          });
        }

        if (target.currentHp <= 0) {
          turnLog.push({ message: `${target.name} has been defeated!`, type: 'enemy_defeated' });
        }

        // Enemy counter-attacks
        const newLivingEnemies = enemyStates.filter((e: EnemyState) => e.currentHp > 0);
        const livingHeroes = heroStates.filter((h: HeroState) => h.currentHp > 0);

        if (newLivingEnemies.length > 0 && livingHeroes.length > 0) {
          const targetHero = livingHeroes.reduce((min: HeroState, h: HeroState) =>
            h.currentHp < min.currentHp ? h : min,
          );

          for (const enemy of newLivingEnemies) {
            const enemyDamage = calculateEnemyAttackDamage(enemy, targetHero);
            targetHero.currentHp = Math.max(0, targetHero.currentHp - enemyDamage);
            turnLog.push({
              message: `${enemy.name} attacks ${targetHero.name} for ${enemyDamage} damage!`,
              type: 'enemy_attack',
            });

            if (targetHero.currentHp <= 0) {
              turnLog.push({ message: `${targetHero.name} has been defeated!`, type: 'hero_defeated' });
            }
          }
        }

        // Check win/loss conditions
        const allHeroesDefeated = heroStates.every((h: HeroState) => h.currentHp <= 0);
        const allEnemiesDefeated = enemyStates.every((e: EnemyState) => e.currentHp <= 0);

        if (allHeroesDefeated) {
          app.logger.info({ userId, battleId: id }, 'Party defeated');
          battle.status = 'defeat';
          const progress = await app.db.query.playerProgress.findFirst({
            where: eq(schema.playerProgress.userId, userId),
          });
          if (progress) {
            await app.db
              .update(schema.playerProgress)
              .set({ battlesLost: progress.battlesLost + 1, updatedAt: new Date() })
              .where(eq(schema.playerProgress.userId, userId));
          }
          turnLog.push({ message: 'Your party has been defeated...', type: 'defeat' });
        } else if (allEnemiesDefeated) {
          // Load dungeon to check floors and boss stats
          const dungeon = await app.db.query.dungeons.findFirst({
            where: eq(schema.dungeons.id, battle.dungeonId),
          });

          if (!dungeon) {
            app.logger.error({ dungeonId: battle.dungeonId }, 'Dungeon not found during battle');
            return reply.status(500).send({ error: 'Internal server error' });
          }

          if (battle.currentFloor < dungeon.floors) {
            // Generate next floor enemies
            battle.currentFloor += 1;
            enemyStates = generateEnemies(dungeon.difficulty, battle.currentFloor);
            turnLog.push({
              message: `Floor ${battle.currentFloor - 1} cleared! Advancing to floor ${battle.currentFloor}...`,
              type: 'floor_clear',
            });
          } else if (battle.currentFloor === dungeon.floors) {
            // Spawn boss
            enemyStates = [
              {
                name: dungeon.bossName,
                currentHp: dungeon.bossHp,
                maxHp: dungeon.bossHp,
                attack: dungeon.bossAttack,
                defense: dungeon.bossDefense,
                speed: 40,
                imageUrl: dungeon.bossImageUrl,
              },
            ];
            battle.currentFloor = dungeon.floors + 1;
            turnLog.push({ message: `The boss ${dungeon.bossName} appears!`, type: 'boss_spawn' });
          } else if (battle.currentFloor === dungeon.floors + 1) {
            // Boss defeated - victory!
            app.logger.info({ userId, battleId: id, dungeonId: battle.dungeonId }, 'Dungeon completed');
            battle.status = 'victory';
            battle.goldEarned = dungeon.rewardGold;
            battle.gemsEarned = dungeon.rewardGems;
            battle.experienceEarned = dungeon.rewardExperience;

            // Update player progress
            const progress = await app.db.query.playerProgress.findFirst({
              where: eq(schema.playerProgress.userId, userId),
            });
            if (progress) {
              await app.db
                .update(schema.playerProgress)
                .set({
                  gold: progress.gold + dungeon.rewardGold,
                  gems: progress.gems + dungeon.rewardGems,
                  dungeonsCompleted: progress.dungeonsCompleted + 1,
                  battlesWon: progress.battlesWon + 1,
                  updatedAt: new Date(),
                })
                .where(eq(schema.playerProgress.userId, userId));
            }

            // Award experience to party heroes
            const partyHeroes = await app.db.query.playerHeroes.findMany({
              where: and(eq(schema.playerHeroes.userId, userId), eq(schema.playerHeroes.isInParty, true)),
            });

            for (const ph of partyHeroes) {
              await app.db
                .update(schema.playerHeroes)
                .set({ experience: ph.experience + dungeon.rewardExperience })
                .where(eq(schema.playerHeroes.id, ph.id));
            }

            turnLog.push({
              message: `Victory! You defeated ${dungeon.bossName} and completed the dungeon!`,
              type: 'victory',
            });
          }
        }
      }

      // Save updated battle
      await app.db
        .update(schema.battles)
        .set({
          heroStates: heroStates as any,
          enemyStates: enemyStates as any,
          turnLog: turnLog as any,
          status: battle.status,
          currentFloor: battle.currentFloor,
          goldEarned: battle.goldEarned,
          gemsEarned: battle.gemsEarned,
          experienceEarned: battle.experienceEarned,
          updatedAt: new Date(),
        })
        .where(eq(schema.battles.id, id));

      battle = await app.db.query.battles.findFirst({
        where: eq(schema.battles.id, id),
      });

      app.logger.info({ userId, battleId: id, status: battle?.status }, 'Battle action processed');
      return battle;
    },
  );

  // GET /api/player/progress - Get player progress
  app.fastify.get('/api/player/progress', {
    schema: {
      description: 'Get player progress',
      tags: ['player', 'progress'],
      response: {
        200: { type: 'object' },
        401: { type: 'object', properties: { error: { type: 'string' } } },
      },
    },
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const requireAuth = app.requireAuth();
    const session = await requireAuth(request, reply);
    if (!session) return;

    const userId = session.user.id;
    app.logger.info({ userId }, 'Fetching player progress');

    await ensurePlayerSetup(app, userId);

    const progress = await app.db.query.playerProgress.findFirst({
      where: eq(schema.playerProgress.userId, userId),
    });

    app.logger.info({ userId }, 'Player progress fetched');
    return progress;
  });

  // GET /api/shop - Get shop items
  app.fastify.get('/api/shop', {
    schema: {
      description: 'Get shop items',
      tags: ['shop'],
      response: {
        200: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: { type: 'object' },
            },
          },
        },
      },
    },
  }, async () => {
    app.logger.info('Fetching shop items');
    const items = await app.db.select().from(schema.shopItems).orderBy(schema.shopItems.rarity);
    app.logger.info({ itemCount: items.length }, 'Shop items fetched');
    return { items };
  });

  // POST /api/shop/purchase - Purchase shop item
  app.fastify.post<{ Body: { shopItemId: string } }>(
    '/api/shop/purchase',
    {
      schema: {
        description: 'Purchase a shop item',
        tags: ['shop'],
        body: {
          type: 'object',
          required: ['shopItemId'],
          properties: {
            shopItemId: { type: 'string', format: 'uuid' },
          },
        },
        response: {
          200: { type: 'object' },
          400: { type: 'object', properties: { error: { type: 'string' } } },
          401: { type: 'object', properties: { error: { type: 'string' } } },
          404: { type: 'object', properties: { error: { type: 'string' } } },
        },
      },
    },
    async (request: FastifyRequest<{ Body: { shopItemId: string } }>, reply: FastifyReply) => {
      const requireAuth = app.requireAuth();
      const session = await requireAuth(request, reply);
      if (!session) return;

      const userId = session.user.id;
      const { shopItemId } = request.body;

      app.logger.info({ userId, shopItemId }, 'Processing purchase');

      await ensurePlayerSetup(app, userId);

      // Load shop item
      const shopItem = await app.db.query.shopItems.findFirst({
        where: eq(schema.shopItems.id, shopItemId),
      });

      if (!shopItem) {
        app.logger.warn({ shopItemId }, 'Shop item not found');
        return reply.status(404).send({ error: 'Shop item not found' });
      }

      // Load player progress
      const progress = await app.db.query.playerProgress.findFirst({
        where: eq(schema.playerProgress.userId, userId),
      });

      if (!progress) {
        app.logger.warn({ userId }, 'Player progress not found');
        return reply.status(500).send({ error: 'Internal server error' });
      }

      // Determine payment method and check funds
      let usedGems = false;
      let cost = 0;

      if (shopItem.costGems && progress.gems >= shopItem.costGems) {
        usedGems = true;
        cost = shopItem.costGems;
      } else if (shopItem.costGold && progress.gold >= shopItem.costGold) {
        usedGems = false;
        cost = shopItem.costGold;
      } else {
        app.logger.warn({ userId, shopItemId }, 'Insufficient funds');
        return reply.status(400).send({ error: 'Insufficient funds' });
      }

      // Deduct cost
      const updateData: any = { updatedAt: new Date() };
      if (usedGems) {
        updateData.gems = progress.gems - cost;
      } else {
        updateData.gold = progress.gold - cost;
      }

      await app.db.update(schema.playerProgress).set(updateData).where(eq(schema.playerProgress.userId, userId));

      // Insert purchase record
      await app.db.insert(schema.purchases).values({
        userId,
        shopItemId,
      });

      let responseData: any = {
        success: true,
        message: '',
        progress: null,
        newHero: undefined,
      };

      if (shopItem.type === 'gold_pack') {
        app.logger.info({ userId, shopItemId, value: shopItem.value }, 'Gold pack purchased');
        await app.db
          .update(schema.playerProgress)
          .set({ gold: updateData.gold + shopItem.value! })
          .where(eq(schema.playerProgress.userId, userId));
        responseData.message = `Received ${shopItem.value} gold!`;
      } else if (shopItem.type === 'gem_pack') {
        app.logger.info({ userId, shopItemId, value: shopItem.value }, 'Gem pack purchased');
        await app.db
          .update(schema.playerProgress)
          .set({ gems: updateData.gems + shopItem.value! })
          .where(eq(schema.playerProgress.userId, userId));
        responseData.message = `Received ${shopItem.value} gems!`;
      } else if (shopItem.type === 'hero_summon') {
        app.logger.info({ userId, shopItemId, rarity: shopItem.rarity }, 'Hero summon purchased');
        const summonedHero = await performHeroSummon(app, userId, shopItem);
        if (summonedHero.newHero) {
          responseData.newHero = summonedHero.newHero;
          responseData.message = `You summoned ${summonedHero.newHero.heroId.name}!`;
        } else {
          responseData.message = `You already own this hero. Refunded ${summonedHero.refund} ${usedGems ? 'gems' : 'gold'}.`;
          // Refund 50%
          const refund = Math.floor(cost / 2);
          if (usedGems) {
            await app.db
              .update(schema.playerProgress)
              .set({ gems: updateData.gems + refund })
              .where(eq(schema.playerProgress.userId, userId));
          } else {
            await app.db
              .update(schema.playerProgress)
              .set({ gold: updateData.gold + refund })
              .where(eq(schema.playerProgress.userId, userId));
          }
        }
      }

      // Fetch updated progress
      const updatedProgress = await app.db.query.playerProgress.findFirst({
        where: eq(schema.playerProgress.userId, userId),
      });

      responseData.progress = updatedProgress;
      app.logger.info({ userId, shopItemId }, 'Purchase completed');
      return responseData;
    },
  );
}

// Helper functions
function generateEnemies(difficulty: string, floor: number): EnemyState[] {
  const count = {
    easy: 2,
    medium: 2 + (Math.random() > 0.5 ? 1 : 0),
    hard: 3,
    legendary: 3,
  }[difficulty] || 2;

  const stats = {
    easy: { hpRange: [40, 80], atkRange: [8, 15], defRange: [3, 8] },
    medium: { hpRange: [80, 150], atkRange: [15, 30], defRange: [8, 18] },
    hard: { hpRange: [150, 250], atkRange: [30, 50], defRange: [18, 30] },
    legendary: { hpRange: [250, 400], atkRange: [50, 80], defRange: [30, 50] },
  }[difficulty] || { hpRange: [40, 80], atkRange: [8, 15], defRange: [3, 8] };

  const names = {
    easy: ['Goblin Scout', 'Cave Bat', 'Skeleton', 'Slime'],
    medium: ['Orc Warrior', 'Lava Golem', 'Dark Knight', 'Fire Sprite'],
    hard: ['Shadow Assassin', 'Demon Knight', 'Wraith', 'Void Walker'],
    legendary: ['Dragon Whelp', 'Ancient Golem', 'Lich', 'Chaos Demon'],
  }[difficulty] || ['Goblin Scout', 'Cave Bat', 'Skeleton', 'Slime'];

  const enemies: EnemyState[] = [];
  for (let i = 0; i < count; i++) {
    const hp = randomRange(stats.hpRange[0], stats.hpRange[1]);
    enemies.push({
      name: names[i % names.length],
      currentHp: hp,
      maxHp: hp,
      attack: randomRange(stats.atkRange[0], stats.atkRange[1]),
      defense: randomRange(stats.defRange[0], stats.defRange[1]),
      speed: 20 + Math.floor(Math.random() * 30),
      imageUrl: `https://picsum.photos/seed/enemy${i}/150/150`,
    });
  }

  return enemies;
}

function randomRange(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function calculateAttackDamage(hero: HeroState, enemy: EnemyState): number {
  const baseDamage = Math.max(1, hero.attack - enemy.defense * 0.5);
  return Math.round(baseDamage * (0.8 + Math.random() * 0.4));
}

function calculateAbilityDamage(hero: HeroState, enemy: EnemyState): number {
  const baseDamage = Math.max(1, hero.attack * hero.abilityDamageMultiplier - enemy.defense * 0.5);
  return Math.round(baseDamage * (0.8 + Math.random() * 0.4));
}

function calculateEnemyAttackDamage(enemy: EnemyState, hero: HeroState): number {
  const baseDamage = Math.max(1, enemy.attack - hero.defense * 0.5);
  return Math.round(baseDamage * (0.8 + Math.random() * 0.4));
}

async function performHeroSummon(
  app: App,
  userId: string,
  shopItem: {
    id: string;
    name: string;
    description: string;
    type: string;
    costGold: number | null;
    costGems: number | null;
    value: number | null;
    imageUrl: string;
    rarity: string;
    createdAt: Date;
  },
): Promise<{ newHero?: any; refund?: number }> {
  // Determine eligible heroes by rarity
  let eligibleRarities: string[] = [];
  if (shopItem.rarity === 'common') {
    eligibleRarities = ['common', 'rare'];
  } else if (shopItem.rarity === 'rare') {
    eligibleRarities = ['rare', 'epic'];
  } else if (shopItem.rarity === 'epic') {
    eligibleRarities = ['epic'];
  } else if (shopItem.rarity === 'legendary') {
    eligibleRarities = ['legendary'];
  }

  const heroes = await app.db.query.heroes.findMany({
    where: inArray(schema.heroes.rarity, eligibleRarities),
  });

  if (heroes.length === 0) {
    app.logger.error({ shopItemId: shopItem.id }, 'No eligible heroes found for summon');
    return {};
  }

  const hero = heroes[Math.floor(Math.random() * heroes.length)];

  // Check if player already owns this hero
  const existing = await app.db.query.playerHeroes.findFirst({
    where: and(eq(schema.playerHeroes.userId, userId), eq(schema.playerHeroes.heroId, hero.id)),
  });

  if (existing) {
    app.logger.info({ userId, heroId: hero.id }, 'Hero summon resulted in duplicate');
    return { refund: Math.floor((shopItem.costGems || shopItem.costGold || 0) / 2) };
  }

  // Insert new hero
  const [newPlayerHero] = await app.db
    .insert(schema.playerHeroes)
    .values({
      userId,
      heroId: hero.id,
      level: 1,
      experience: 0,
      currentHp: hero.baseHp,
      isInParty: false,
    })
    .returning();

  const result = await app.db.query.playerHeroes.findFirst({
    where: eq(schema.playerHeroes.id, newPlayerHero.id),
    with: { hero: true },
  });

  app.logger.info({ userId, heroId: hero.id }, 'New hero summoned');
  return { newHero: result };
}
