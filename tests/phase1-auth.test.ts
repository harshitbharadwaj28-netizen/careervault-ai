import { describe, it, expect, beforeAll } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";
import { signSessionToken, verifySessionToken } from "@/lib/jwt";
import { RegisterSchema, LoginSchema } from "@/lib/validators/auth";

beforeAll(() => {
  process.env.JWT_SECRET =
    "test-jwt-secret-key-with-more-than-32-characters-for-vitest";
});

describe("Phase 1 Auth Helpers", () => {
  it("hashes and verifies passwords with unique bcrypt salts", async () => {
    const hash1 = await hashPassword("StrongPass123");
    const hash2 = await hashPassword("StrongPass123");

    expect(hash1).not.toBe("StrongPass123");
    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword("StrongPass123", hash1)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash1)).toBe(false);
  });

  it("signs and verifies JWT session payloads and rejects tampered tokens", async () => {
    const token = await signSessionToken({
      sub: "user-123",
      email: "student@example.com",
      role: "USER",
      name: "Student User",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      sub: "user-123",
      email: "student@example.com",
      role: "USER",
      name: "Student User",
    });

    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
  });

  it("validates register and login schemas strictly", () => {
    expect(
      RegisterSchema.safeParse({
        name: "Aarav",
        email: "  AARAV@Example.com ",
        password: "Password1",
      }).success
    ).toBe(true);

    expect(
      RegisterSchema.safeParse({
        name: "Aarav",
        email: "bad-email",
        password: "Password1",
      }).success
    ).toBe(false);

    expect(
      RegisterSchema.safeParse({
        name: "Aarav",
        email: "aarav@example.com",
        password: "weak",
      }).success
    ).toBe(false);

    expect(
      LoginSchema.safeParse({ email: "aarav@example.com", password: "x" })
        .success
    ).toBe(true);
  });
});
