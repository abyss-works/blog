// 헬스체크 데이터베이스 연결 상태 점검 검증. 실행: pnpm exec tsx scripts/verify-health.ts
import assert from "node:assert/strict";
import { checkHealth } from "../lib/health";

async function main() {
  // 1. pingDb 성공 시 { ok: true, db: "ok" } 반환
  const okStatus = await checkHealth(async () => [{ "?column?": 1 }]);
  assert.deepEqual(okStatus, { ok: true, db: "ok" });

  // 2. pingDb가 내부 정보가 포함된 Error로 거부되면 내부 세부를 노출하지 않고 상태만 반환
  const errStatus = await checkHealth(async () => {
    throw new Error(
      "FATAL: password authentication failed for postgres://user:secret@host/db",
    );
  });
  assert.deepEqual(errStatus, { ok: false, db: "error" });
  assert.deepEqual(Object.keys(errStatus).sort(), ["db", "ok"]);
  const serialized = JSON.stringify(errStatus);
  assert.equal(serialized.includes("FATAL"), false);
  assert.equal(serialized.includes("secret"), false);
  assert.equal(serialized.includes("postgres://"), false);

  // 3. pingDb가 Error가 아닌 값으로 거부되어도 { ok: false, db: "error" } 반환
  const nonErrorStatus = await checkHealth(async () => {
    throw "timeout";
  });
  assert.deepEqual(nonErrorStatus, { ok: false, db: "error" });

  console.log("verify-health: PASS 7");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
