import { describe, test, expect } from "bun:test";
import { api, authenticatedApi, signUpTestUser, expectStatus } from "./helpers";

describe("API Integration Tests", () => {
  let authToken: string;
  let userId: string;
  let dungeonId: string;
  let heroId: string;
  let battleId: string;
  let shopItemId: string;

  // ===== Auth Setup =====
  test("Sign up test user", async () => {
    const { token, user } = await signUpTestUser();
    authToken = token;
    userId = user.id;
    expect(authToken).toBeDefined();
    expect(userId).toBeDefined();
  });

  // ===== Heroes Tests =====
  test("GET /api/heroes returns heroes list", async () => {
    const res = await api("/api/heroes");
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.heroes).toBeDefined();
    expect(Array.isArray(data.heroes)).toBe(true);
    if (data.heroes.length > 0) {
      heroId = data.heroes[0].id;
    }
  });

  test("GET /api/player/heroes without auth returns 401", async () => {
    const res = await api("/api/player/heroes");
    await expectStatus(res, 401);
  });

  test("GET /api/player/heroes with auth returns heroes", async () => {
    const res = await authenticatedApi("/api/player/heroes", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.heroes).toBeDefined();
  });

  test("PUT /api/player/heroes/{id}/party without isInParty returns 400", async () => {
    const res = await authenticatedApi(
      "/api/player/heroes/00000000-0000-0000-0000-000000000001/party",
      authToken,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }
    );
    await expectStatus(res, 400);
  });

  test("PUT /api/player/heroes/{id}/party with invalid UUID format returns 400", async () => {
    const res = await authenticatedApi(
      "/api/player/heroes/invalid-uuid/party",
      authToken,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isInParty: true }),
      }
    );
    await expectStatus(res, 400);
  });

  test("PUT /api/player/heroes/{id}/party hero not found returns 404", async () => {
    const res = await authenticatedApi(
      "/api/player/heroes/00000000-0000-0000-0000-000000000099/party",
      authToken,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isInParty: true, partySlot: 1 }),
      }
    );
    await expectStatus(res, 404);
  });

  // ===== Dungeons Tests =====
  test("GET /api/dungeons returns dungeons list", async () => {
    const res = await api("/api/dungeons");
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.dungeons).toBeDefined();
    expect(Array.isArray(data.dungeons)).toBe(true);
    if (data.dungeons.length > 0) {
      dungeonId = data.dungeons[0].id;
    }
  });

  test("GET /api/dungeons/{id} with invalid UUID format returns 400", async () => {
    const res = await api("/api/dungeons/invalid-uuid");
    await expectStatus(res, 400);
  });

  test("GET /api/dungeons/{id} dungeon not found returns 404", async () => {
    const res = await api(
      "/api/dungeons/00000000-0000-0000-0000-000000000000"
    );
    await expectStatus(res, 404);
  });

  // ===== Battles Tests =====
  test("POST /api/battles without auth returns 401", async () => {
    if (!dungeonId) {
      // Skip if no dungeon available
      return;
    }
    const res = await api("/api/battles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dungeonId }),
    });
    await expectStatus(res, 401);
  });

  test("POST /api/battles without dungeonId returns 400", async () => {
    const res = await authenticatedApi("/api/battles", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await expectStatus(res, 400);
  });

  test("POST /api/battles with invalid dungeonId format returns 400", async () => {
    const res = await authenticatedApi("/api/battles", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dungeonId: "invalid-uuid" }),
    });
    await expectStatus(res, 400);
  });

  test("POST /api/battles with nonexistent dungeonId returns 404", async () => {
    const res = await authenticatedApi("/api/battles", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dungeonId: "00000000-0000-0000-0000-000000000000",
      }),
    });
    await expectStatus(res, 404);
  });

  test("POST /api/battles with valid dungeonId returns 201", async () => {
    if (!dungeonId) {
      // Skip if no dungeon available
      return;
    }
    const res = await authenticatedApi("/api/battles", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dungeonId }),
    });
    await expectStatus(res, 201);
    const data = await res.json();
    if (data.id) {
      battleId = data.id;
    }
  });

  test("GET /api/battles/{id} without auth returns 401", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await api(`/api/battles/${battleId}`);
    await expectStatus(res, 401);
  });

  test("GET /api/battles/{id} with nonexistent ID returns 404", async () => {
    const res = await authenticatedApi(
      "/api/battles/00000000-0000-0000-0000-000000000000",
      authToken
    );
    await expectStatus(res, 404);
  });

  test("GET /api/battles/{id} with valid ID returns 200", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await authenticatedApi(`/api/battles/${battleId}`, authToken);
    await expectStatus(res, 200);
  });

  test("POST /api/battles/{id}/action without auth returns 401", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await api(`/api/battles/${battleId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actionType: "attack",
        heroId: "00000000-0000-0000-0000-000000000001",
      }),
    });
    await expectStatus(res, 401);
  });

  test("POST /api/battles/{id}/action without heroId returns 400", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await authenticatedApi(
      `/api/battles/${battleId}/action`,
      authToken,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionType: "attack" }),
      }
    );
    await expectStatus(res, 400);
  });

  test("POST /api/battles/{id}/action without actionType returns 400", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await authenticatedApi(
      `/api/battles/${battleId}/action`,
      authToken,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heroId: "test-hero" }),
      }
    );
    await expectStatus(res, 400);
  });

  test("POST /api/battles/{id}/action with invalid actionType returns 400", async () => {
    if (!battleId) {
      // Skip if battle not created
      return;
    }
    const res = await authenticatedApi(
      `/api/battles/${battleId}/action`,
      authToken,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionType: "invalid", heroId: "test-hero" }),
      }
    );
    await expectStatus(res, 400);
  });

  test("POST /api/battles/{id}/action with valid action returns 200", async () => {
    if (!battleId || !heroId) {
      // Skip if battle or hero not available
      return;
    }
    const res = await authenticatedApi(
      `/api/battles/${battleId}/action`,
      authToken,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actionType: "attack",
          heroId,
          targetIndex: 0,
        }),
      }
    );
    await expectStatus(res, 200);
  });

  // ===== Player Progress Tests =====
  test("GET /api/player/progress without auth returns 401", async () => {
    const res = await api("/api/player/progress");
    await expectStatus(res, 401);
  });

  test("GET /api/player/progress with auth returns 200", async () => {
    const res = await authenticatedApi("/api/player/progress", authToken);
    await expectStatus(res, 200);
  });

  // ===== Shop Tests =====
  test("GET /api/shop returns items list", async () => {
    const res = await api("/api/shop");
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.items).toBeDefined();
    if (Array.isArray(data.items) && data.items.length > 0) {
      shopItemId = data.items[0].id;
    }
  });

  test("POST /api/shop/purchase without auth returns 401", async () => {
    const res = await api("/api/shop/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopItemId: "00000000-0000-0000-0000-000000000001",
      }),
    });
    await expectStatus(res, 401);
  });

  test("POST /api/shop/purchase without shopItemId returns 400", async () => {
    const res = await authenticatedApi("/api/shop/purchase", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await expectStatus(res, 400);
  });

  test("POST /api/shop/purchase with invalid UUID format returns 400", async () => {
    const res = await authenticatedApi("/api/shop/purchase", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopItemId: "invalid-uuid" }),
    });
    await expectStatus(res, 400);
  });

  test("POST /api/shop/purchase with nonexistent item returns 404", async () => {
    const res = await authenticatedApi("/api/shop/purchase", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopItemId: "00000000-0000-0000-0000-000000000000",
      }),
    });
    await expectStatus(res, 404);
  });

  test("POST /api/shop/purchase with valid item returns 200", async () => {
    if (!shopItemId) {
      // Skip if no shop item available
      return;
    }
    const res = await authenticatedApi("/api/shop/purchase", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopItemId }),
    });
    await expectStatus(res, 200);
  });
});
