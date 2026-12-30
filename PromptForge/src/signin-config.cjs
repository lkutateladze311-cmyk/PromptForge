"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes, timingSafeEqual } = require("node:crypto");

// This configuration is only read by the owner's loopback process. Hosted
// applications use their own environment, even when sharing the same machine.
module.exports = function signinConfig(
  profile,
  origin,
  allowed,
  fail,
  log = console.log,
) {
  const file = path.join(profile, "sign-in.json");
  const callback = origin + "/auth/google/callback";
  let values = {},
    code;
  if (allowed && fs.existsSync(file)) {
    try {
      const stored = JSON.parse(fs.readFileSync(file, "utf8"));
      for (const provider of ["google", "email"]) {
        if (!stored[provider]) continue;
        try {
          values[provider] =
            provider === "google" ? google(stored.google) : email(stored.email);
        } catch {
          console.warn(
            "Invalid " +
              provider +
              " settings. Check Settings > Sign-in setup.",
          );
        }
      }
    } catch {
      console.warn(
        "Could not read all saved sign-in settings. Check Settings > Sign-in setup.",
      );
    }
  }
  function clean(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function google(input) {
    let source = input;
    if (input.json) {
      try {
        source = JSON.parse(input.json.replace(/^\uFEFF/, "")).web;
      } catch {
        fail(422, "Choose the JSON file downloaded from Google Auth Platform.");
      }
      if (!source)
        fail(
          422,
          "Choose a Web application client. Desktop app credentials cannot be used.",
        );
      if (
        !Array.isArray(source.redirect_uris) ||
        !source.redirect_uris.includes(callback)
      )
        fail(
          422,
          "Add " +
            callback +
            " to Authorized redirect URIs and download the updated JSON.",
        );
    }
    const id = clean(source.client_id);
    const secret = clean(source.client_secret);
    if (!/^[a-zA-Z0-9_-]{5,200}\.apps\.googleusercontent\.com$/.test(id))
      fail(
        422,
        "Check the Google client ID. It should end in .apps.googleusercontent.com.",
      );
    if (!/^[!-~]{10,500}$/.test(secret) || secret.includes("*"))
      fail(
        422,
        "Enter the full Google client secret. A masked value cannot be used.",
      );
    return {
      client_id: id,
      client_secret: secret,
      callback: input.json ? callback : clean(input.callback) || callback,
    };
  }
  function email(input) {
    const key = clean(input.key),
      sender = clean(input.sender).toLowerCase();
    if (!/^re_[A-Za-z0-9_-]{8,500}$/.test(key))
      fail(
        422,
        "Use your Resend sending key starting with re_. Check for missing characters or spaces.",
      );
    if (
      sender.length > 254 ||
      !/^[-A-Za-z0-9+._]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(sender)
    )
      fail(422, "Enter a sender address such as login@yourdomain.com.");
    if (sender.endsWith("@resend.dev") && sender !== "onboarding@resend.dev")
      fail(422, "Use onboarding@resend.dev for your own test inbox.");
    return { key, sender, freeConfirmed: input.freeConfirmed === true };
  }
  function rotate() {
    if (!allowed) return;
    code = randomBytes(6).toString("hex");
    log(
      "Sign-in setup code: " +
        code +
        "   Keep private. Replaced after every save.",
    );
  }
  function update(input) {
    if (!allowed || !code) fail(404, "Unavailable.");
    const typed = clean(input.code).toLowerCase();
    if (
      !/^[a-f0-9]{12}$/.test(typed) ||
      !timingSafeEqual(Buffer.from(code), Buffer.from(typed))
    )
      fail(
        403,
        "Enter the latest Sign-in setup code from the server window. It changes after each save.",
      );
    const provider = input.provider;
    if (!["email", "google"].includes(provider))
      fail(422, "Choose an available service.");
    const next = { ...values };
    if (input.remove === true) delete next[provider];
    else next[provider] = provider === "google" ? google(input) : email(input);
    const temp = file + "." + randomBytes(12).toString("hex") + ".tmp";
    try {
      fs.writeFileSync(temp, JSON.stringify(next), { flag: "wx", mode: 0o600 });
      fs.renameSync(temp, file);
    } catch {
      try {
        fs.unlinkSync(temp);
      } catch {}
      fail(
        500,
        "Could not write your private PromptForge settings. Check your profile folder permissions.",
      );
    }
    values = next;
    rotate();
  }
  return {
    rotate,
    update,
    info: () =>
      allowed
        ? { google: !!values.google, email: !!values.email, callback }
        : null,
    google: () =>
      values.google?.callback === callback
        ? {
            client_id: values.google.client_id,
            client_secret: values.google.client_secret,
          }
        : undefined,
    googleMismatch: () =>
      !!values.google && values.google.callback !== callback,
    allowEmail: (env = process.env) =>
      env.PF_FREE_EMAIL_CONFIRMED === "1" ||
      (allowed && values.email?.freeConfirmed === true),
    emailEnv: () =>
      values.email
        ? { RESEND_API_KEY: values.email.key, EMAIL_FROM: values.email.sender }
        : process.env,
  };
};
