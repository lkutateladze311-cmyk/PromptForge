# Public launch is on hold

This build is for private, single-process testing. Keep real checkout off. The owner must approve any expense explicitly before it is incurred. There is no scheduled upgrade after 30 days.

## Before any provider activation

- [ ] Confirm eligible use, age, location, consent and the exact key's current free project and disconnected billing. Check current model pricing, access and actual rate ceilings. Reduce the app limits where necessary.
- [ ] Test only the needed models using synthetic inputs. Confirm Live text compatibility separately. Verify rejected and expired keys, paused state, provider resets and owner locking with the actual project.
- [ ] Confirm optional Google login, mailbox restrictions and delivery with controlled test accounts. Use local sign-in alone when a free service cannot be verified.

## Before inviting customers

- [ ] Establish capacity to honor advertised balances with error and retry margins. At 18 attempts per day, even one fully used Ultra subscription exceeds a 30-day pool. Do not sell on these limits.
- [ ] Review [Google's terms](https://aistudio.google.com/docs/terms), launch regions, age restrictions, user consent, usage policies, privacy, retention, deletion, attribution and consumer obligations. Assess each destination for user data.
- [ ] Review model output for accuracy, creative quality, platform compatibility, safety and accessibility. Test real low-end devices, major browsers, Windows launchers and the intended VS Code version.
- [ ] Design and audit public authentication, session revocation, account recovery, authorization, abuse controls and security monitoring. Disable local owner and setup tools publicly. The current local owner authorization cannot enable a public AI deployment.
- [ ] Validate a separate deployment architecture, TLS, backup restoration, retention, disk limits, failure alerts and concurrent traffic. One local SQLite process is the current design. An external service would require separate authorization.
- [ ] Rehearse Paddle sandbox checkout through a reachable signed webhook using test accounts. Validate upgrades, renewals, downgrades, expiration, refunds, chargebacks, payment failure and reconciliation. Prepare support, tax and cancellation policies.
- [ ] Review unit economics and receive explicit owner authorization for any paid change. This build has no live checkout route. Public launch requires further implementation and testing.
