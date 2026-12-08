export interface HealthStatus {
  ok: boolean;
  db: "ok" | "error";
}

/** 데이터베이스 연결 상태를 점검하고 내부 오류 세부 없이 상태를 반환한다. */
export async function checkHealth(
  pingDb: () => Promise<unknown>,
): Promise<HealthStatus> {
  try {
    await pingDb();
    return { ok: true, db: "ok" };
  } catch {
    return { ok: false, db: "error" };
  }
}
