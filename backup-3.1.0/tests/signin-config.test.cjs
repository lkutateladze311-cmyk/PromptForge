"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const configure = require("../src/signin-config.cjs");
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
const origin = "http://127.0.0.1:5173",
  callback = origin + "/auth/google/callback";
const web = {
  client_id: "local-fixture.apps.googleusercontent.com",
  client_secret: "fixture-secret-only",
  redirect_uris: [callback],
};
const mail = {
  provider: "email",
  sender: "onboarding@resend.dev",
  key: "re_local_fixture",
};
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-login-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let code;
  const load = (allowed = true) =>
    configure(dir, origin, allowed, fail, (text) => {
      code = text.match(/code: ([a-f0-9]{12})/)[1];
    });
  const config = load();
  config.rotate();
  return { load, config, code: () => code, dir };
}
test("loopback setup requires the current private code and a Google web client with the registered redirect", (t) => {
  const { config, code, dir } = fixture(t);
  const first = code();
  const update = (data) =>
    config.update({
      code: first,
      provider: "google",
      json: JSON.stringify(data),
    });
  assert.throws(() => config.update({ ...mail, code: "invalid" }), {
    status: 403,
  });
  assert.throws(() => update({ installed: web }), /Web application/);
  assert.throws(
    () => update({ web: { ...web, redirect_uris: [callback + "/"] } }),
    /Authorized redirect URIs/,
  );
  assert.throws(
    () => update({ web: { ...web, client_secret: "************" } }),
    /full Google client secret/,
  );
  assert.equal(code(), first);
  assert.equal(fs.readdirSync(dir).length, 0);
  update({ web });
  assert.notEqual(code(), first);
  assert.throws(() => update({ web }), { status: 403 });
  assert.deepEqual(config.info(), { google: true, email: false, callback });
  assert.deepEqual(Object.keys(config.google()).sort(), [
    "client_id",
    "client_secret",
  ]);
});
test("provider choices survive a restart, stay out of the browser response and are ignored when local setup is off", (t) => {
  const { load, code, config } = fixture(t);
  const save = (data) => config.update({ ...data, code: code() });
  assert.throws(
    () => save({ ...mail, sender: "someone@resend.dev" }),
    /onboarding/,
  );
  assert.throws(() => save({ ...mail, key: "unusable" }), { status: 422 });
  save(mail);
  save({ provider: "google", ...web });
  const restarted = load();
  assert.deepEqual(restarted.info(), { google: true, email: true, callback });
  assert.equal(restarted.google().client_secret, web.client_secret);
  assert.equal(restarted.emailEnv().RESEND_API_KEY, mail.key);
  assert.equal(restarted.emailEnv().EMAIL_FROM, mail.sender);
  const disabled = load(false);
  assert.equal(disabled.info(), null);
  assert.equal(disabled.google(), undefined);
  assert.equal(disabled.emailEnv(), process.env);
  assert.throws(() => disabled.update({ ...mail, code: code() }), {
    status: 404,
  });
  save({ provider: "google", remove: true });
  assert.deepEqual(load().info(), { google: false, email: true, callback });
  save({ ...mail, sender: "user@example.org" });
  assert.equal(load().emailEnv().EMAIL_FROM, "user@example.org");
  save({ provider: "email", remove: true });
  assert.equal(load().emailEnv(), process.env);
});
