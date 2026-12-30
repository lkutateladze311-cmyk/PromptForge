import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  ShieldCheck,
} from "./vendor/icons.mjs";
import { useApp } from "./hooks.js";
import { api, announceSession, google } from "./client.js";
import { Modal, Progress } from "./ui.jsx";

export function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.86-6.86C35.9 2.37 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.99 6.2C12.43 13.72 17.78 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M47 24.5c0-1.57-.15-3.09-.38-4.5H24v9h12.94c-.58 2.96-2.26 5.48-4.77 7.18l7.73 6C44.42 38 47 31.9 47 24.5Z"
      />
      <path
        fill="#FBBC05"
        d="M10.55 28.58a14.48 14.48 0 0 1 0-9.16l-7.99-6.2a24.05 24.05 0 0 0 0 21.56l7.99-6.2Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.82l-7.73-6c-2.15 1.45-4.91 2.32-8.17 2.32-6.22 0-11.57-4.22-13.45-9.92l-7.99 6.2C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}
function Outside({ href, children }) {
  return (
    <a target="_blank" rel="noreferrer noopener" href={href}>
      {children}
      <ArrowUpRight />
    </a>
  );
}
function Callback({ url }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <div className="redirect">
        <code>{url}</code>
        <button
          type="button"
          aria-label="Copy redirect URI"
          title="Copy redirect URI"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setMessage("Copied");
            } catch {
              setMessage("Select the address and copy it manually.");
            }
          }}
        >
          {message === "Copied" ? <Check /> : <Copy />}
        </button>
      </div>
      {message && <small role="status">{message}</small>}
    </>
  );
}
export function SigninSetup({ provider = "google", fromLogin = false }) {
  const { device, refresh, setDialog, user } = useApp();
  const [active, choose] = useState(provider);
  const [busy, setBusy] = useState(false);
  const [saved, success] = useState("");
  const [error, fail] = useState("");
  const [manual, toggle] = useState(false);
  const [test, setTest] = useState(true);
  const setup = device?.setup;
  if (!setup)
    return (
      <Modal title="Sign-in setup">
        <p>Ask the server owner to configure your sign-in methods.</p>
      </Modal>
    );
  const isGoogle = active === "google";
  const name = isGoogle ? "Google" : "Email";
  const ready = isGoogle ? user.googleReady : user.emailReady;
  const change = (value) => {
    choose(value);
    fail("");
    success("");
    toggle(false);
    setTest(true);
  };
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const remove = e.nativeEvent.submitter?.name === "remove";
    if (
      remove &&
      !confirm(
        "Remove this local configuration? Any existing server settings will take effect.",
      )
    )
      return;
    setBusy(true);
    fail("");
    const form = new FormData(e.currentTarget);
    try {
      const input = { provider: active, code: form.get("code"), remove };
      if (!remove) {
        if (isGoogle && !manual) {
          const json = form.get("client");
          if (!json?.size || json.size > 64000)
            throw Error(
              "Choose the small Web application JSON file downloaded from Google.",
            );
          input.json = await json.text();
        } else if (isGoogle) {
          input.client_id = form.get("client_id");
          input.client_secret = form.get("client_secret");
        } else {
          input.freeConfirmed = form.get("freeConfirmed") === "on";
          input.key = form.get("key");
          input.sender = test ? "onboarding@resend.dev" : form.get("sender");
        }
      }
      await api("signin-config", input);
      success(remove ? "removed" : "saved");
      announceSession();
      await refresh();
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  }
  const finish = () => setDialog(user.signedIn ? null : { type: "auth" });
  return (
    <Modal
      variant="setup"
      title="Sign-in setup"
      locked={busy}
      onClose={() => setDialog(fromLogin ? { type: "auth" } : null)}
    >
      <div className="providerSwitch">
        {["google", "email"].map((k) => (
          <button
            key={k}
            aria-pressed={k === active}
            disabled={busy}
            onClick={() => change(k)}
          >
            {k === "google" ? <GoogleMark /> : <Mail />}
            {k === "google" ? "Google" : "Email codes"}
            {(k === "google" ? user.googleReady : user.emailReady) && <Check />}
          </button>
        ))}
      </div>
      {saved ? (
        <div className="configured">
          <div className="checkSeal">
            <Check />
          </div>
          <h3>
            {name} settings {saved}
          </h3>
          <p>
            {saved === "removed"
              ? "The local override was removed. Any previous server settings now apply."
              : user.signedIn
                ? "To keep your projects, connect this method to your current account in Settings."
                : "Test this method from Sign in. Saving settings does not verify your credentials."}
          </p>
          {saved === "saved" && ready && !user.signedIn && (
            <button
              className="primary block"
              disabled={busy}
              onClick={async () => {
                if (!isGoogle)
                  return setDialog({ type: "auth", initial: "mail" });
                setBusy(true);
                try {
                  await google(false);
                } catch (e) {
                  fail(e.message);
                  setBusy(false);
                }
              }}
            >
              {isGoogle ? "Continue with Google" : "Continue with email"}{" "}
              <ArrowRight />
            </button>
          )}
          {error && (
            <p role="alert" className="formError">
              {error}
            </p>
          )}
          <button
            className={
              saved === "saved" && ready && !user.signedIn
                ? "secondary block"
                : "primary block"
            }
            onClick={finish}
          >
            {user.signedIn ? "Done" : "Go to sign in"} <ArrowRight />
          </button>
          <button
            className="link block"
            onClick={() => change(isGoogle ? "email" : "google")}
          >
            Set up {isGoogle ? "email" : "Google"}
          </button>
        </div>
      ) : (
        <form onSubmit={save} key={active} autoComplete="off">
          <fieldset disabled={busy} className="setupSteps">
            {isGoogle ? (
              <>
                <div>
                  <h3>Create a Google web client</h3>
                  {setup.googleMismatch && (
                    <p role="alert" className="formError">
                      Your saved client uses a different return address. Reopen
                      the original port or register the address below and import
                      the updated client.
                    </p>
                  )}
                  <p>
                    Open{" "}
                    <Outside href="https://console.cloud.google.com/auth/overview">
                      Google Auth Platform
                    </Outside>
                    . Choose a project, finish Branding and Audience, then
                    select <b>Clients → Create client → Web application</b>.
                  </p>
                  <p>
                    Add this exact address under <b>Authorized redirect URIs</b>
                    .
                  </p>
                  <Callback url={setup.callback} />
                  <p>
                    Use the same browser and port for the whole sign-in. If
                    Google limits your audience, add your account as a test
                    user. The Gemini key is separate.
                  </p>
                </div>
                <div>
                  <h3>Import your credentials</h3>
                  {manual ? (
                    <div className="fieldgrid">
                      <label>
                        Client ID
                        <input
                          required
                          name="client_id"
                          autoComplete="off"
                          placeholder="…apps.googleusercontent.com"
                        />
                      </label>
                      <label>
                        Client secret
                        <input
                          required
                          type="password"
                          autoComplete="new-password"
                          name="client_secret"
                          placeholder="Full secret"
                        />
                      </label>
                    </div>
                  ) : (
                    <>
                      <p>
                        Download the web client JSON from Google and choose it
                        here.
                      </p>
                      <label className="jsonfile">
                        Google client JSON
                        <input
                          required
                          name="client"
                          type="file"
                          accept=".json,application/json"
                        />
                      </label>
                    </>
                  )}
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      fail("");
                      toggle(!manual);
                    }}
                  >
                    {manual
                      ? "Choose a JSON file instead"
                      : "Enter client ID and secret manually"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h3>Choose who can receive codes</h3>
                  <p>
                    {setup.emailPaused
                      ? "Your sender is saved but delivery is paused. Enter its key again and confirm free delivery below."
                      : "Use the existing Resend integration on a free account. Limit of 20 attempts per 24 hours for this installation."}
                  </p>
                  <label className="radioRow">
                    <input
                      name="mode"
                      type="radio"
                      checked={test}
                      onChange={() => setTest(true)}
                    />
                    Test with my own Resend inbox
                  </label>
                  <label className="radioRow">
                    <input
                      name="mode"
                      type="radio"
                      checked={!test}
                      onChange={() => setTest(false)}
                    />
                    Send from a verified domain
                  </label>
                  {test ? (
                    <p>
                      Use the exact email you registered with Resend. The sender
                      is <b>onboarding@resend.dev</b>.
                    </p>
                  ) : (
                    <>
                      <p>
                        Add your domain in{" "}
                        <Outside href="https://resend.com/domains">
                          Resend Domains
                        </Outside>{" "}
                        and verify the DNS records first.
                      </p>
                      <label>
                        Sender address
                        <input
                          name="sender"
                          type="email"
                          required
                          placeholder="login@yourdomain.com"
                        />
                      </label>
                    </>
                  )}
                </div>
                <div>
                  <h3>Add your Resend sending key</h3>
                  <p>
                    Open{" "}
                    <Outside href="https://resend.com/api-keys">
                      Resend API Keys
                    </Outside>
                    , create a key with <b>Sending access</b> and copy it below.
                  </p>
                  <label>
                    Resend API key
                    <input
                      type="password"
                      name="key"
                      autoComplete="new-password"
                      required
                      placeholder="re_…"
                    />
                  </label>
                </div>
              </>
            )}
            <div>
              {!isGoogle && !setup.emailEnabledByEnv && (
                <label className="radioRow">
                  <input type="checkbox" name="freeConfirmed" required />I
                  verified free sending with no paid overages for this key.
                  Enable email codes on this computer.
                </label>
              )}
              <h3>Confirm this change</h3>
              <p>
                Find the latest <b>Sign-in setup code</b> in your PromptForge
                server window. It changes after each save.
              </p>
              <label>
                Sign-in setup code
                <input
                  type="password"
                  autoComplete="off"
                  name="code"
                  required
                  minLength={12}
                  maxLength={12}
                  placeholder="12 characters"
                />
              </label>
            </div>
          </fieldset>
          <small className="privateHint">
            <ShieldCheck />
            Saved in your private computer profile.{" "}
            {ready
              ? "Overrides current settings for this login method."
              : "No restart needed."}
          </small>
          {error && (
            <p role="alert" className="formError">
              {error}
            </p>
          )}
          <div className="row wrap setupActions">
            <button type="submit" disabled={busy} className="primary">
              <Progress busy={busy}>
                Save {isGoogle ? "Google" : "email"} setup <ArrowRight />
              </Progress>
            </button>
            {setup[active] && (
              <button
                type="submit"
                formNoValidate
                disabled={busy}
                name="remove"
              >
                Remove saved settings
              </button>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}

export function Connections() {
  const { user, device, setDialog } = useApp();
  const config = device?.setup;
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  const linkGoogle = async () => {
    if (user.localAccount) return setDialog({ type: "linkGoogle" });
    try {
      setBusy(true);
      await google(true);
    } catch (err) {
      fail(err.message);
      setBusy(false);
    }
  };
  if (!config && !user.googleReady && !user.emailReady) return null;
  return (
    <section className="connections">
      <div className="row wrap">
        <h2>
          <ShieldCheck />
          Sign-in methods
        </h2>
        {config && (
          <button
            className="secondary"
            onClick={() => setDialog({ type: "setup" })}
          >
            Sign-in setup <ArrowRight />
          </button>
        )}
      </div>
      <p>
        {user.localAccount
          ? "Link another sign-in method here to keep your existing projects."
          : user.signedIn
            ? "Manage the sign-in methods for this workspace."
            : "Choose how people sign in to this installation."}
      </p>
      <div className="providerList">
        {["google", "email"].map((provider) => {
          const g = provider === "google",
            ready = g ? user.googleReady : user.emailReady,
            linked = g ? user.googleLinked : !!user.email;
          if (!ready && !config && !linked) return null;
          const canLink =
            ready &&
            user.signedIn &&
            !linked &&
            (user.localAccount || (g && !!user.email));
          return (
            <div key={provider}>
              <div className="providerMark">
                {g ? <GoogleMark /> : <Mail />}
              </div>
              <div className="grow">
                <b>{g ? "Google" : "Email codes"}</b>
                <small>
                  {!ready
                    ? !g && config?.emailPaused
                      ? "Delivery paused"
                      : g && config?.googleMismatch
                        ? "Check return address"
                        : "Setup required"
                    : linked
                      ? "Linked"
                      : !g && user.emailTest
                        ? "Owner inbox only"
                        : "Configured"}
                </small>
              </div>
              {canLink ? (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={
                    g
                      ? linkGoogle
                      : () =>
                          setDialog({
                            type: "auth",
                            initial: "mail",
                            link: true,
                          })
                  }
                >
                  Link {g ? "Google" : "email"}
                </button>
              ) : config && !ready ? (
                <button
                  className="link"
                  onClick={() => setDialog({ type: "setup", provider })}
                >
                  Set up <ArrowRight />
                </button>
              ) : ready && !user.signedIn ? (
                <button
                  className="link"
                  onClick={() =>
                    setDialog({ type: "auth", initial: g ? undefined : "mail" })
                  }
                >
                  Sign in
                </button>
              ) : (
                linked && <Check />
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="formError">
          {error}
        </p>
      )}
    </section>
  );
}
export function LinkGoogle() {
  const { user } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState("");
  return (
    <Modal title="Link Google account" locked={busy}>
      <p>
        Confirm your password, then choose{" "}
        {user.email || "a Gmail or Google Workspace account"}. You’ll keep your
        existing projects and username.
      </p>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const password = new FormData(e.currentTarget).get("password");
          try {
            setBusy(true);
            await google(true, { password, owner: user.name });
          } catch (err) {
            fail(err.message);
            setBusy(false);
          }
        }}
      >
        <label>
          Current password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </label>
        {error && (
          <p className="formError" role="alert">
            {error}
          </p>
        )}
        <button className="googleAction" disabled={busy}>
          <GoogleMark />
          Continue with Google
        </button>
      </form>
    </Modal>
  );
}
