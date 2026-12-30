import { GoogleMark } from "./Providers.jsx";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Mail,
  ShieldCheck,
} from "./vendor/icons.mjs";
import { useApp } from "./hooks.js";
import { Modal, Progress } from "./ui.jsx";
import { api, google, announceSession } from "./client.js";

function Password({ name, label, next, hint }) {
  const [open, reveal] = useState(false);
  return (
    <div className="pass">
      <label htmlFor={name}>{label}</label>
      <div>
        <input
          required
          name={name}
          id={name}
          type={open ? "text" : "password"}
          maxLength={256}
          autoComplete={next ? "new-password" : "current-password"}
          placeholder={next ? "At least 15 characters" : "Enter your password"}
        />
        <button
          type="button"
          className="icon"
          aria-label={(open ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={open}
          onClick={() => reveal(!open)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 12Q6 5 12 5T22 12Q18 19 12 19T2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {open && <path d="M3 3L21 21" />}
          </svg>
        </button>
      </div>
      {hint && <small>Try a passphrase with several unrelated words.</small>}
    </div>
  );
}
export function Recovery({ secret, dismiss }) {
  const [copied, setCopied] = useState(false);
  const [failed, fail] = useState(false);
  return (
    <Modal title="Save your recovery key" onClose={dismiss}>
      <p>
        You’re signed in as <strong>{secret.name}</strong>. Save this key in a
        password manager. It lets you reset your password once on this computer.
      </p>
      <div className="keybox">
        <code>{secret.key}</code>
        <button
          className="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(secret.key);
              setCopied(true);
              fail(false);
            } catch {
              fail(true);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy key"}
        </button>
      </div>
      <p role="status">
        {failed
          ? "Select the key above and copy it manually."
          : "This key is shown only once. Keep it private."}
      </p>
      <button className="primary block" onClick={dismiss}>
        Continue <ArrowRight />
      </button>
    </Modal>
  );
}
const titles = {
  login: "Welcome back",
  register: "Create account",
  reset: "Reset password",
  change: "Change password",
  mail: "Sign in with email",
  code: "Check your inbox",
  provider: "Sign in",
};
export function Auth({ initial, link = false }) {
  const { user, device, d, studio, page, refresh, setDialog, showSecret } =
    useApp();
  const [remaining, countdown] = useState(0);
  const [otp, typeOtp] = useState("");
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => countdown(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  const home = user.localReady ? "login" : "provider";
  const [step, setStep] = useState(initial || home);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [carry, keep] = useState(false);
  const [remember, stay] = useState(false);
  const mail = step === "mail" || step === "code";
  const creating = step === "register";
  const login = step === "login";
  const changing = step === "change";
  const form = step !== "provider";
  const providers = step === home || creating;
  function switchTo(mode) {
    setError("");
    setStep(mode);
  }
  function transfer() {
    try {
      sessionStorage.removeItem("pf2.transfer");
      if (carry)
        sessionStorage.setItem(
          "pf2.transfer",
          JSON.stringify({ studio, until: Date.now() + 300000 }),
        );
    } catch {
      /* Signing in still works without draft storage. */
    }
  }
  async function run(action) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function sendCode(password) {
    await api("email/start", {
      email: email.trim(),
      ...(link ? { link: true, owner: user.name, password } : {}),
    });
    typeOtp("");
    countdown(60);
    switchTo("code");
  }
  function submit(e) {
    e.preventDefault();
    if (!form) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (step === "mail") {
        await sendCode(fields.current);
        return;
      }
      if (!mail && !login && fields.confirmation !== fields.password)
        throw Error("The passwords do not match.");
      const answer =
        step === "code"
          ? await api("email/verify", {
              code: fields.code,
              ...(link ? { link: true, owner: user.name } : {}),
            })
          : await api("auth/" + step, {
              ...fields,
              remember,
              owner: changing ? user.name : undefined,
            });
      if (!changing && !link) transfer();
      if (answer.recovery)
        showSecret({ key: answer.recovery, name: answer.account.name });
      const account = await refresh();
      if (!account?.signedIn)
        throw Error("Allow cookies for this site, then sign in again.");
      announceSession();
      setDialog(null);
    });
  }
  const subtitle = {
    login: "Sign in to open your projects and history.",
    register: "Save projects and prompt history on this computer.",
    reset:
      "Enter your username and the recovery key you saved. This signs out your other sessions.",
    change: "Your other sessions will end and you’ll get a new recovery key.",
    mail: link
      ? "Verify an unused address to sign in to this workspace with an email code."
      : "We’ll send a one-time code. Your first verified sign-in creates a free account.",
    code:
      "Enter the code sent to " + email + " in this browser within 10 minutes.",
    provider:
      user.googleReady || user.emailReady
        ? "Choose a sign-in method to open your workspace."
        : "No sign-in method is available. Check the server settings or continue as a guest.",
  };
  return (
    <Modal
      title={link && step === "mail" ? "Link your email" : titles[step]}
      locked={busy}
      variant="auth"
    >
      <p className="sub">{subtitle[step]}</p>
      <form onSubmit={submit} className="stack">
        <fieldset disabled={busy} key={step} className="stack">
          {providers &&
            (user.googleReady || user.emailReady || device?.setup) && (
              <div className="providerChoices">
                {(user.googleReady || device?.setup) && (
                  <button
                    type="button"
                    className={
                      user.googleReady ? "googleAction" : "providerSetup"
                    }
                    onClick={() => {
                      if (!user.googleReady)
                        return setDialog({
                          type: "setup",
                          provider: "google",
                          fromLogin: true,
                        });
                      run(async () => {
                        transfer();
                        await google(false);
                      });
                    }}
                  >
                    <GoogleMark />
                    {user.googleReady ? (
                      "Continue with Google"
                    ) : (
                      <>
                        Set up Google <ArrowRight />
                      </>
                    )}
                  </button>
                )}
                {(user.emailReady || device?.setup) && (
                  <button
                    type="button"
                    className={user.emailReady ? "secondary" : "providerSetup"}
                    onClick={() =>
                      user.emailReady
                        ? switchTo("mail")
                        : setDialog({
                            type: "setup",
                            provider: "email",
                            fromLogin: true,
                          })
                    }
                  >
                    <Mail />
                    {user.emailReady ? (
                      "Continue with email"
                    ) : (
                      <>
                        Set up email <ArrowRight />
                      </>
                    )}
                  </button>
                )}
                {form && <div className="divide">or use a username</div>}
              </div>
            )}
          {mail ? (
            step === "code" ? (
              <label>
                Verification code
                <input
                  className="codeentry"
                  autoFocus
                  name="code"
                  required
                  placeholder="00000000"
                  inputMode="numeric"
                  pattern="[0-9]{8}"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) =>
                    typeOtp(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    typeOtp(
                      e.clipboardData
                        .getData("text")
                        .replace(/[^0-9]/g, "")
                        .slice(0, 8),
                    );
                  }}
                  maxLength={8}
                />
              </label>
            ) : (
              <label>
                Email address
                <input
                  type="email"
                  autoFocus
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )
          ) : (
            form && (
              <>
                {!changing ? (
                  <label>
                    Username
                    <input
                      autoFocus
                      required
                      name="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      autoComplete="username"
                      minLength={3}
                      maxLength={32}
                      placeholder={
                        creating ? "Choose a username" : "Enter your username"
                      }
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                    {creating && (
                      <small>
                        3–32 letters, numbers, periods, dashes or underscores.
                      </small>
                    )}
                  </label>
                ) : (
                  <input
                    type="hidden"
                    autoComplete="username"
                    name="username"
                    value={user.name}
                  />
                )}
                {step === "reset" && (
                  <label>
                    Recovery key
                    <input
                      autoComplete="off"
                      spellCheck={false}
                      required
                      name="recovery"
                      maxLength={60}
                      placeholder="Paste your one-time key"
                    />
                  </label>
                )}
                {changing && (
                  <Password name="previous" label="Current password" />
                )}
                <Password
                  name="password"
                  label={login || creating ? "Password" : "New password"}
                  next={!login}
                  hint={!login}
                />
                {!login && (
                  <Password name="confirmation" label="Confirm password" next />
                )}
                <div className="row wrap authPrefs">
                  <label className="checkline">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => stay(e.target.checked)}
                    />
                    Remember me for 30 days
                  </label>
                  {login && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => switchTo("reset")}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
              </>
            )
          )}
          {link && step === "mail" && (
            <Password name="current" label="Current password" />
          )}
          {step === "mail" && user.emailTest && (
            <small className="inboxHint">
              Test mode · Enter the exact address you used to register with
              Resend.
            </small>
          )}
          {!link &&
            !changing &&
            page === "studio" &&
            (d.idea || d.output) &&
            step !== "code" && (
              <label className="checkline">
                <input
                  type="checkbox"
                  checked={carry}
                  onChange={(e) => keep(e.target.checked)}
                />
                Bring this draft into my account
              </label>
            )}
          {error && (
            <p className="formError" role="alert">
              {error}
            </p>
          )}
          {form && (
            <button className="primary" disabled={busy}>
              <Progress busy={busy}>
                {login
                  ? "Sign in"
                  : step === "mail"
                    ? "Send code"
                    : step === "code"
                      ? "Verify code"
                      : titles[step]}{" "}
                <ArrowRight />
              </Progress>
            </button>
          )}
          {(login || creating) && (
            <div className="authSwitch">
              {creating ? "Already have an account?" : "New to PromptForge?"}
              <button
                type="button"
                className="link"
                onClick={() => switchTo(creating ? "login" : "register")}
              >
                {creating ? "Sign in" : "Create account"}
              </button>
            </div>
          )}
          {step === "code" && (
            <div className="row wrap codeOptions">
              <button
                className="link"
                type="button"
                onClick={() => switchTo("mail")}
              >
                Change email
              </button>
              <button
                className="link"
                type="button"
                disabled={remaining > 0}
                onClick={() =>
                  link ? switchTo("mail") : run(() => sendCode())
                }
              >
                {remaining ? "Resend in " + remaining + "s" : "Resend code"}
              </button>
            </div>
          )}
          {(mail || step === "reset") && (
            <button
              type="button"
              onClick={() => (link ? setDialog(null) : switchTo(home))}
            >
              {link ? "Cancel" : "Back to sign in"}
            </button>
          )}
        </fieldset>
      </form>
      {user.localReady && !mail && (
        <small className="authNote">
          {changing || step === "reset" ? <KeyRound /> : <ShieldCheck />}Local
          accounts are stored on this computer.
        </small>
      )}
    </Modal>
  );
}
