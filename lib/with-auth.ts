import type { NextRequest } from "next/server";
import { verifyCsrf } from "@/lib/csrf";
import { getSession, type AuthSession } from "@/lib/dal";

export interface WithAuthOptions {
  requireJsonContentType?: boolean;
}

export function withAuth<Context = unknown>(
  handler: (
    request: NextRequest,
    context: Context,
    session: AuthSession,
  ) => Promise<Response>,
  options?: WithAuthOptions,
) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    const csrf = verifyCsrf({
      method: request.method,
      url: request.url,
      headers: {
        origin: request.headers.get("origin"),
        referer: request.headers.get("referer"),
        host: request.headers.get("host"),
        forwardedHost: request.headers.get("x-forwarded-host"),
        forwardedProto: request.headers.get("x-forwarded-proto"),
        secFetchSite: request.headers.get("sec-fetch-site"),
        contentType: request.headers.get("content-type"),
      },
      trustedOrigins: process.env.BETTER_AUTH_URL
        ? [process.env.BETTER_AUTH_URL]
        : [],
      requireJsonContentType: options?.requireJsonContentType,
    });
    if (!csrf.ok) {
      return Response.json({ error: csrf.error }, { status: csrf.status });
    }

    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(request, context, session);
  };
}
