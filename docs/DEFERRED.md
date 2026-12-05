# DISHAA: Deferred fixes and open items to come back to

Status: living list · Owner: Sankeerthan Sornapoodi · Started: 2026-12-03

Things we agreed to fix later, so they are not lost. Each item says why it matters and what should trigger the fix. Add new ones at the bottom of a section; mark done with the date instead of deleting.

## 1. Privacy and accounts (blocks any public launch)

Context: ADR-029 (2026-12-03) added sign-in with email or Google. ADR-028 logs the raw question text. Together they can create identified immigration questions. The R19 release gate applies.

- [ ] **Write the privacy policy and a short privacy notice** that say what is kept (email, question text, logs), why, for how long, who can see it, and how to delete it. The founder said he will work out how to maintain this. Needed before a public URL, and Google's sign-in setup asks for a privacy policy link.
- [ ] **Decide whether a logged question may be tied to an account.** Options: never join them (log a random request id only), or join them for support and abuse control with a short retention. The choice decides how bad the R19 risk is.
- [ ] **Account data rules:** retention, account deletion (and what happens to that person's logs), who has access, and what an email may be used for (sign-in only?).
- [x] **Auth service chosen (2026-12-05, ADR-031):** Amazon Cognito Essentials with managed login, email and password plus Google. Still to do: Cognito domain and branding, token lifetimes, email verification rule, SES setup and price check, Terraform for the user pool.
- [x] **Google button:** no longer needed on our page. Google sign-in runs on Cognito's hosted page (ADR-031), which follows Google's rules for the consent screen. Still to do: the Google OAuth consent screen and a privacy policy link.
- [ ] Build the **PII layer** (redact before write, plus a leak test in the eval harness), or turn raw-text logging off (R19 gate, DESIGN section 11.5).

## 2. Speed on phones (3D landing page)

Context: the 3D landing page is finalized for looks. It loads about 600 KB of JavaScript (three.js) plus a 180 KB plane model, and draws about 37 clouds (roughly 600 sprites). The founder chose realism first and will cut latency afterwards.

- [ ] **Measure on real phones** (a mid-range Android and an older iPhone), not only in a desktop browser. Record load time, frames per second and battery. Our checks so far used a software renderer.
- [ ] **Adaptive quality:** fewer clouds on small screens or when frames per second drops, a lower pixel ratio cap, and a quality switch.
- [ ] **Load the 3D scene after the page's first paint,** so the heading, button and sign-in options show at once and the sky fades in.
- [ ] **Shrink the files:** compress the plane model (Draco or meshopt), serve scripts and model with Brotli or gzip from CloudFront, and tree-shake three.js further.
- [ ] **Static fallback for weak devices:** a still image of the final frame (or the flat SVG scene) when WebGL is slow or missing.
- [ ] On narrow screens the plane's turn at the left edge can clip. Check portrait phones and adjust the path.
- [ ] Real GPU check of the landing animation itself (smoothness of the landing, the 5-second tilt, the turbulence).

## 3. Frontend items still open

- [ ] **Where the three tiles go:** Explore, Copyright and trademark, Support currently link to placeholders (#explore, #legal, #support).
- [ ] **Plane model licence:** the pack is labelled CC0, but its credits say "Created by Codex for Zuujis" (AI-generated). Not independently verified. Re-check before the repo goes public, or replace the model (assets/models/PLANE-CREDITS.txt).
- [ ] **Satoshi font:** the site uses DM Sans as a stand-in. Add Satoshi files if the founder gets them.
- [ ] **Frontend hosting** (S3 plus CloudFront, Terraform) is not yet a recorded decision.
- [ ] The **design canvas artifact** (Main.dc.html) still shows an early version of the landing page. The repo's frontend folder is the current design.
- [x] The **thinking-plane** indicator is placed in the chat header (2026-12-03): a still plane logo beside the title that flies an orbit under and over the title while thinking. The older standalone version stays in frontend/components/thinking-plane.html.
- [ ] Screens still to design: what happens after sign-in, the chat screen, answer states (see the list agreed on 2026-12-03).
- [ ] **Chat screen (draft 2026-12-03):** the Yes/No intake and the answers are UI only. Email and Google sign-in currently open the chat directly so the screen can be reviewed. Wire the real sign-in, `/ask` and the intake (FR-1) later.
- [ ] **Attachments (+) and voice (mic) buttons** are shown but disabled. Uploaded files add a privacy and storage question (R19), so decide before enabling. Voice needs its own decision.
- [ ] **Pipeline view:** drawn as a two-lane architecture diagram (frontend/pipeline.js): before you ask (sources, chunks, embeddings, pgvector, freshness job) and when you ask (query typed, words to numbers, search, model matrix, output with citations, evals). The numbers, matrix and similarity scores are made up for the picture. The founder will brainstorm how to make it more visual. Decide what real data, if any, it shows (it must not show other users' questions). The picture should stay in step with the real design (embedding model and vector size are not decided yet, so '1,024 numbers' is a placeholder).
- [ ] **Intake "No" path:** DISHAA answers general questions without tailoring. Define the exact behaviour (PRD FR-3, FR-10) and add eval cases.
- [ ] **Sky theme checks (ADR-030):** look at the sign-in and chat screens and a portrait phone in the new colours, check text contrast on the sky gradient, and decide whether the plane's red should be a little deeper.
- [ ] **Replace the sign-in stub (ADR-031):** Get started should redirect to the Cognito sign-in page and return to the chat. Update frontend/app.js and the sign-in screen accordingly.
