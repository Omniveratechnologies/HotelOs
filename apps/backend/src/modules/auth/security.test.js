import test from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test_jwt_secret_for_unit_tests_32chars";
process.env.ENCRYPTION_MASTER_KEY =
  process.env.ENCRYPTION_MASTER_KEY || "test_encryption_master_key_32chars!!";

const { generateTwoFactorChallengeToken, verifyTwoFactorChallengeToken } =
  await import("#/shared/utils/jwt.js");
const { verifyTwoFactorLoginBodySchema } =
  await import("./schemas/twoFactor.schemas.js");
const { isPositiveAmount } = await import("#/shared/utils/money.js");

const userId = "507f1f77bcf86cd799439011";

test("2FA challenge token is bound to the user and short-lived", () => {
  const token = generateTwoFactorChallengeToken(userId);
  assert.ok(token);
  assert.equal(
    verifyTwoFactorChallengeToken(token, userId)?.userId,
    String(userId),
  );
  assert.equal(
    verifyTwoFactorChallengeToken(token, "507f1f77bcf86cd799439012"),
    null,
  );
  assert.equal(verifyTwoFactorChallengeToken("garbage", userId), null);
  assert.equal(verifyTwoFactorChallengeToken("", userId), null);
});

test("2FA verify schema requires a signed challenge token", () => {
  const base = { userId, token: "123456", challengeToken: "signed" };
  assert.ok(verifyTwoFactorLoginBodySchema.safeParse(base).success);
  const { challengeToken: _unused, ...withoutChallenge } = base;
  assert.ok(
    !verifyTwoFactorLoginBodySchema.safeParse(withoutChallenge).success,
  );
});

test("positive amount validation rejects zero, negative, NaN, non-numeric", () => {
  assert.equal(isPositiveAmount(100), true);
  assert.equal(isPositiveAmount("250.50"), true);
  for (const value of [
    0,
    -1,
    "-50",
    NaN,
    Infinity,
    "abc",
    null,
    undefined,
    "",
  ]) {
    assert.equal(
      isPositiveAmount(value),
      false,
      `${String(value)} should fail`,
    );
  }
});
