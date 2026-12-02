// 상태 변경 인증 API CSRF 검증 로직 확인. 실행: pnpm exec tsx scripts/verify-csrf.ts
import assert from "node:assert/strict";
import { verifyCsrf } from "../lib/csrf";

let count = 0;
function check(fn: () => void) {
  fn();
  count += 1;
}

// 1. 안전 메서드(GET, HEAD, OPTIONS)는 Origin·Content-Type 없이 허용한다.
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "GET",
      url: "http://localhost:3000/api/posts",
      headers: {},
    }),
    { ok: true },
  );
  assert.deepEqual(
    verifyCsrf({
      method: " head ",
      url: "http://localhost:3000/api/posts",
      headers: {},
    }),
    { ok: true },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "OPTIONS",
      url: "http://localhost:3000/api/posts",
      headers: {},
    }),
    { ok: true },
  );
});

// 2. 동일 출처 Origin + application/json POST 허용
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
});

// 3. application/json; charset=utf-8 파라미터 포함 POST 허용
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        contentType: "Application/JSON; charset=utf-8",
      },
    }),
    { ok: true },
  );
});

// 4. 리버스 프록시(x-forwarded-proto, x-forwarded-host)에서 외부 Origin 허용
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "https://blog.abyssworks.dev",
        forwardedProto: "https, http",
        forwardedHost: "blog.abyssworks.dev, internal:3000",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
});

// 5. Origin 누락 시 동일 출처 Referer 폴백 허용
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        referer: "https://blog.abyssworks.dev/admin",
        forwardedProto: "https",
        forwardedHost: "blog.abyssworks.dev",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
  // 공백뿐인 Origin도 미존재로 취급해 Referer로 폴백한다.
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "   ",
        referer: "http://localhost:3000/admin",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
});

// 6. Origin·Referer 모두 누락된 POST -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 7. 타 출처 Origin(정상 Referer 동반 시에도) -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "https://evil.example",
        referer: "http://localhost:3000/admin",
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 8. Origin: null(정상 Referer 동반 시에도) -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "null",
        referer: "http://localhost:3000/admin",
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 9. Origin 누락 + 타 출처 Referer -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        referer: "https://evil.example/page",
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 10. Sec-Fetch-Site: cross-site 및 same-site -> 403 거부, same-origin 및 none -> 통과
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        secFetchSite: "cross-site",
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        secFetchSite: "same-site",
        contentType: "application/json",
      },
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        secFetchSite: "same-origin",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "http://localhost:3000",
        secFetchSite: "none",
        contentType: "application/json",
      },
    }),
    { ok: true },
  );
});

// 11. 폼 CSRF 미디어 타입 및 Content-Type 누락 POST -> 415 거부
check(() => {
  for (const contentType of [
    "text/plain",
    "application/x-www-form-urlencoded",
    null,
    undefined,
  ]) {
    assert.deepEqual(
      verifyCsrf({
        method: "POST",
        url: "http://localhost:3000/api/posts",
        headers: {
          origin: "http://localhost:3000",
          contentType,
        },
      }),
      { ok: false, status: 415, error: "Content-Type must be application/json" },
    );
  }
});

// 12. DELETE는 동일 출처 Origin이 있으면 Content-Type 없이 허용(기본 false), 명시 true 시 415
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "DELETE",
      url: "http://localhost:3000/api/posts/1",
      headers: {
        origin: "http://localhost:3000",
      },
    }),
    { ok: true },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "DELETE",
      url: "http://localhost:3000/api/posts/1",
      headers: {
        origin: "http://localhost:3000",
      },
      requireJsonContentType: true,
    }),
    { ok: false, status: 415, error: "Content-Type must be application/json" },
  );
});

// 13. trustedOrigins 허용 및 비유효 스킴/URL 무시
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://127.0.0.1:3000/api/posts",
      headers: {
        origin: "https://blog.abyssworks.dev",
        contentType: "application/json",
      },
      trustedOrigins: [
        "https://blog.abyssworks.dev/extra/path",
        "file:///etc/passwd",
        "null",
        "not-a-url",
      ],
    }),
    { ok: true },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "not-a-valid-url",
      headers: {
        origin: "file:///etc/passwd",
        contentType: "application/json",
      },
      trustedOrigins: ["file:///etc/passwd", "null"],
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 14. 금지 문자가 포함된 호스트 헤더 거부 및 허용 출처 부재 시 403
check(() => {
  for (const badHost of [
    "evil.example/path",
    "evil.example\\path",
    "user@evil.example",
    "evil.example extra",
  ]) {
    assert.deepEqual(
      verifyCsrf({
        method: "POST",
        url: "http://localhost:3000/api/posts",
        headers: {
          origin: "https://evil.example",
          forwardedProto: "https",
          forwardedHost: badHost,
          contentType: "application/json",
        },
      }),
      { ok: false, status: 403, error: "Forbidden" },
    );
  }
});

// 15. PUT/PATCH 기본 JSON 강제 및 requireJsonContentType: false 재정의
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "PUT",
      url: "http://localhost:3000/api/posts/1",
      headers: {
        origin: "http://localhost:3000",
        contentType: "text/plain",
      },
    }),
    { ok: false, status: 415, error: "Content-Type must be application/json" },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "PATCH",
      url: "http://localhost:3000/api/posts/1",
      headers: {
        origin: "http://localhost:3000",
        contentType: "text/plain",
      },
    }),
    { ok: false, status: 415, error: "Content-Type must be application/json" },
  );
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/upload",
      headers: {
        origin: "http://localhost:3000",
        contentType: "multipart/form-data; boundary=abc",
      },
      requireJsonContentType: false,
    }),
    { ok: true },
  );
});

// 16. trustedOrigins 설정 시 X-Forwarded-Host 스푸핑 -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://localhost:3000/api/posts",
      headers: {
        origin: "https://evil.example",
        forwardedProto: "https",
        forwardedHost: "evil.example",
        contentType: "application/json",
      },
      trustedOrigins: ["https://blog.abyssworks.dev"],
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 17. trustedOrigins(https) 설정 시 X-Forwarded-Proto 누락으로 인한 http 다운그레이드 Origin -> 403 거부
check(() => {
  assert.deepEqual(
    verifyCsrf({
      method: "POST",
      url: "http://blog.abyssworks.dev/api/posts",
      headers: {
        origin: "http://blog.abyssworks.dev",
        host: "blog.abyssworks.dev",
        contentType: "application/json",
      },
      trustedOrigins: ["https://blog.abyssworks.dev"],
    }),
    { ok: false, status: 403, error: "Forbidden" },
  );
});

// 18. forwardedHost/host에 ? 또는 # 포함 시 허용 출처 등록 차단 -> 403 거부
check(() => {
  for (const badHost of ["evil.example?foo=1", "evil.example#frag"]) {
    assert.deepEqual(
      verifyCsrf({
        method: "POST",
        url: "http://localhost:3000/api/posts",
        headers: {
          origin: "https://evil.example",
          forwardedProto: "https",
          forwardedHost: badHost,
          contentType: "application/json",
        },
      }),
      { ok: false, status: 403, error: "Forbidden" },
    );
    assert.deepEqual(
      verifyCsrf({
        method: "POST",
        url: "http://localhost:3000/api/posts",
        headers: {
          origin: "http://evil.example",
          host: badHost,
          contentType: "application/json",
        },
      }),
      { ok: false, status: 403, error: "Forbidden" },
    );
  }
});

// 19. 비RFC-6454 Origin(userinfo, 경로, 쿼리, 해시, 말미 /) -> 403 거부
check(() => {
  for (const malformedOrigin of [
    "https://attacker@blog.abyssworks.dev",
    "https://user:pass@blog.abyssworks.dev",
    "https://blog.abyssworks.dev/path",
    "https://blog.abyssworks.dev/",
    "https://blog.abyssworks.dev?a=1",
    "https://blog.abyssworks.dev?",
    "https://blog.abyssworks.dev#frag",
    "https://blog.abyssworks.dev#",
  ]) {
    assert.deepEqual(
      verifyCsrf({
        method: "POST",
        url: "http://localhost:3000/api/posts",
        headers: {
          origin: malformedOrigin,
          contentType: "application/json",
        },
        trustedOrigins: ["https://blog.abyssworks.dev"],
      }),
      { ok: false, status: 403, error: "Forbidden" },
    );
  }
});

console.log(`verify-csrf: PASS ${count}`);
