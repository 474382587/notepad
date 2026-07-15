import { NextResponse } from "next/server";
import { AuthError, ForbiddenError } from "./auth";
import { ZodError } from "zod";

export function json<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function errorResponse(err: unknown) {
  if (err instanceof AuthError) {
    return json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ForbiddenError) {
    return json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return json({ error: "Validation failed", details: err.flatten() }, { status: 400 });
  }
  console.error(err);
  return json({ error: "Internal server error" }, { status: 500 });
}
