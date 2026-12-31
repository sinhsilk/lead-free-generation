// ModchkLock: atomic compare-and-swap + capped counter for the
// Academy module-check (Checker round 5, BLOCKER B2).
//
// Why a separate Worker: Cloudflare Pages Functions cannot define a
// Durable Object class; the class must live in a Worker script and
// be bound into the Pages project (dashboard: Workers & Pages >
// lead-free-generation project > Settings > Bindings > Add >
// Durable Object, variable name MODCHK_LOCK, namespace = this
// Worker's ModchkLock class; or wrangler.toml [[durable_objects.
// bindings]] name="MODCHK_LOCK" class_name="ModchkLock"
// script_name="modchk-lock"). Deploy this Worker first
// (wrangler deploy in workers/modchk-lock/), then add the binding
// and redeploy Pages. Until then module-check.js falls back to its
// fail-closed KV nonce protocol.
//
// Each Durable Object instance is single-threaded and its storage
// is strongly consistent, so a CAS decided here cannot be won by
// two contenders in different locations -- the exact window KV
// eventual consistency left open.
export class ModchkLock {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
    }
    // blockConcurrencyWhile makes read-decide-write one atomic step
    // even if the runtime interleaves awaits inside this instance.
    return this.state.blockConcurrencyWhile(async () => {
      if (body.op === "cas") return this.cas(body);
      if (body.op === "incr") return this.incr(body);
      return Response.json({ ok: false, error: "bad_op" }, { status: 400 });
    });
  }

  async cas(body) {
    const key = "cas:" + String(body.key || "");
    const cur = (await this.state.storage.get(key)) || null;
    const curVersion = cur ? cur.version : 0;
    const curNonce = cur ? cur.nonce : null;
    // First transition for a key (fresh, legacy-migrated, or state
    // written by the pre-lock KV protocol at any version): accept
    // the caller's baseline once. Serialization makes this safe --
    // the first contender writes, every other contender then sees
    // a stored record its stale expectation cannot match.
    // Baseline reset after KV expiry (Checker round 6, MAJOR-2): the
    // KV state record has a 24h TTL but this CAS record does not, so
    // a learner returning after >24h reads version 0 while the lock
    // still holds version >=1 and would conflict forever. Accept an
    // expectedVersion=0 reset only once the stored record is at
    // least as old as the KV TTL -- by then the KV record it mirrors
    // is certainly gone, and serialization still admits one winner:
    // the reset writes a fresh updatedAt, so a second concurrent
    // reset contender conflicts instead of also winning.
    const KV_STATE_TTL_MS = 86400 * 1000;
    const resetOk = body.expectedVersion === 0 && cur &&
      typeof cur.updatedAt === "number" &&
      Date.now() - cur.updatedAt >= KV_STATE_TTL_MS;
    const expectedOk = cur
      ? (curVersion === body.expectedVersion &&
          curNonce === body.expectedNonce) || resetOk
      : true;
    if (!expectedOk) return Response.json({ ok: false, conflict: true });
    if (body.nextVersion !== body.expectedVersion + 1)
      return Response.json({ ok: false, error: "bad_version" }, { status: 400 });
    await this.state.storage.put(key, {
      version: body.nextVersion,
      nonce: String(body.nextNonce || ""),
      updatedAt: Date.now(),
    });
    return Response.json({ ok: true, version: body.nextVersion });
  }

  async incr(body) {
    const key = "ctr:" + String(body.key || "");
    const cur = (await this.state.storage.get(key)) || { n: 0 };
    if (cur.n >= body.cap) return Response.json({ ok: false, capped: true });
    const next = { n: cur.n + 1 };
    await this.state.storage.put(key, next);
    if (body.ttlSeconds)
      await this.state.storage.setAlarm(Date.now() + body.ttlSeconds * 1000);
    return Response.json({ ok: true, n: next.n });
  }

  async alarm() {
    // Daily counters expire: drop counter keys, keep CAS records
    // (state versions must never reset under a live module check).
    const all = await this.state.storage.list({ prefix: "ctr:" });
    for (const key of all.keys()) await this.state.storage.delete(key);
  }
}

export default {
  async fetch() {
    return new Response("modchk-lock: Durable Object only", { status: 404 });
  },
};
