# Etunim public site: content plan

Written 22 December 2026 from `lungan-app` (`development`) and `etunim` (`origin/development` at `825e13b`).

> GitHub Pages will serve everything on `main`. If this file is merged there, it is public at `/plans/site-plan.md`. Leave it uncommitted, or delete it before the first merge to `main`.

## Decisions

| Topic | Decision |
| --- | --- |
| Scope | Match everything `lungan-app` has, except Templates (Etunim has no equivalent) |
| Availability | "Coming soon to iPhone and Apple Watch." No store badge until the listing is live |
| Screenshots | Made by a script in the private `etunim` repo |
| How-to content | New in-app Help in `etunim`, opened from a row in Settings. The wiki is generated from it |
| Price line | "Truly Free™ — No account. No ads. No subscription.", plus "No analytics." |
| TestFlight and Videos pages | Added only when an invite link and a screencast exist |
| Tagline | "Keep your count." |

## What differs from Lungan

- **No analytics and no network use.** Lungan's TelemetryDeck, iCloud and Usage Data text must not be carried over. Privacy needs an Apple Health section instead.
- **iPhone and Apple Watch only.** No Mac or iPad copy, screenshots, badges or form options.
- **Never run on a real device** (etunim #1, #2). Copy that depends on device behavior is held back; see [Claims to hold](#claims-to-hold).
- **No Help screen, screenshot script or header image script** in `etunim` yet.
- **`etunim`'s `main` holds only the initial commit.** GitHub runs issue workflows from the default branch, so the private half of issue sync does nothing until a release reaches `main`.
- **The app's accent orange is too light for link text** on white: `#E8590C` is 3.58:1, below the 4.5:1 minimum.

## Order of work

| Phase | Result | Repo | Waits for |
| --- | --- | --- | --- |
| 1 | Home, Support, Privacy, README and checks go live | `etunim-app` | Nothing |
| 2 | Issue forms, Discussions, issue sync | both | Phase 1; you create two tokens |
| 3 | Screenshot script, then screenshots on the home page | both | Phase 1 |
| 4 | In-app Help, then the wiki and fuller Support page | both | The Help issue |
| 5 | TestFlight page | `etunim-app` | Device checks (#1, #2); a public invite link |
| 6 | Videos page | `etunim-app` | A screencast |
| 7 | App Store badge and wording | `etunim-app` | A live App Store listing |

Phases 2, 3 and 4 do not depend on each other. As with Lungan, each phase is a branch into `development`, then a `development` to `main` PR, which publishes it.

---

## Phase 1: core site

This phase also gives etunim #5 its privacy policy URL: `https://dan-snelson.github.io/etunim-app/privacy.html`.

### Files

| File | Source | Change |
| --- | --- | --- |
| `.nojekyll`, `lightbox.js` | Lungan | Copy as is |
| `.gitignore` | Lungan | Copy, and add `plans/` if you want this file kept out for good |
| `style.css` | Lungan | Change `--accent` only: `#B03F00` light (5.9:1 on white, 5.4:1 on cards), `#FF7A1A` dark (7.2:1). Both are already in Etunim's `AccentColor` |
| `images/etunim_icon.png`, `etunim_icon_128.png` | `etunim/images/Etunim.icon` | Export at 1024 px with Icon Composer's `ictool`, then scale to 128 px |
| `screenshots/web/header/header-1200x514.png` | New | Icon, "Etunim", "Keep your count.", with faint rings in place of Lungan's prompter lines |
| `scripts/make-social-preview.swift` | Lungan | New name, tagline, colors and ring decoration |
| `index.html`, `support.html`, `privacy.html` | New copy | Below |
| `README.md` | Lungan's structure | Below |
| `scripts/check-site.mjs`, `check-site.test.mjs` | Lungan | Below |
| `.github/workflows/site-checks.yml` | Lungan | Update the comments |

Nav: Support, Privacy. Footer: Home, Support, Privacy. Other links are added in the phase that creates their target.

### Home page

1. **Header image**, then `Etunim`.
2. **Lead:** "Etunim is an interval timer for iPhone and Apple Watch. Set how long each rep lasts, how many reps, and how many sets, then follow three rings while it keeps count."
3. **Price line**, then "Coming soon to iPhone and Apple Watch."
4. **Three rings, one glance**, in place of Lungan's "Three ways to present":
   - **Seconds** (outer): the time left in this rep.
   - **Reps** (middle): the reps left in this set.
   - **Sets** (inner): the sets left in the session.
   - Between them, a single teal countdown for rest.
5. **Features** card:

   | Feature | Facts to use |
   | --- | --- |
   | Duration, Reps, Sets | 1 to 60 seconds, or 5, 10, 15, 20, 25 or 30 minutes; 1 to 99 reps; 1 to 99 sets |
   | Recovery | Set Recovery from 0:05 to 15:00; optional Rep Recovery from 0:01 to 1:00 |
   | Presets and Quick Favorites | Save a timer, star it, start it with one tap. Quick HIIT and Steady Breathing are included |
   | Sounds and haptics | Six sounds; separate sound and haptic settings for each of four events; an optional 3-second lead-in and last-3-seconds ticks |
   | Locked iPhone | Notifications for reps, recoveries and the session end; a Live Activity on the Lock Screen and in the Dynamic Island |
   | Apple Watch | Follow, start, pause, resume and stop from the wrist. Timers are set up on iPhone |
   | Apple Health | Each finished session is saved as a workout; heart rate and calories are included when Apple Watch takes part. Can be turned off |
   | Accessibility | VoiceOver, Dynamic Type, Increase Contrast, and the phase always shown in words as well as color |

6. **Platforms:** iPhone with iOS 27.2 or later. Apple Watch with watchOS 27.2 or later, optional, and paired with an iPhone running Etunim.
7. **Learn more**, the Apple trademark line (iPhone, Apple Watch and Apple Health only), and the footer.

### Support page

A short guide written from `docs/agents/product.md` and `iphone.md`. Phase 4 lines it up with in-app Help.

- **Set up a timer:** the three pickers, and Set Recovery in Settings.
- **During a session:** Play, Pause, Resume and Stop. Stop acts at once, with no confirmation.
- **Presets and Quick Favorites:** save, star, one-tap start, Undo.
- **No sound?** Etunim follows the Silent switch; haptics still play. While the iPhone is locked, sounds also follow notification and Focus settings.
- **Alerts stop on a long locked session:** iOS limits how many can wait at once, so with short reps they run out sooner. Tap **Keep going** on the last alert, or open Etunim. The timer itself stays correct.
- **Apple Watch:** open Etunim on the iPhone once first. The Watch can then start the last timer without the iPhone nearby.
- **Apple Health:** what is saved, how to turn it off, how to allow access later (Health app, your picture, Apps, Etunim). A session stopped before 60 seconds is not saved.
- **Contact:** GitHub issues and `support@snelson.us`, with a request not to post health data.

### Privacy page

| Section | Content |
| --- | --- |
| Who we are | Same as Lungan |
| The short version | No accounts, analytics, tracking or advertising. Etunim makes no network connections of its own. The developer receives nothing |
| Apple Health: what is saved | Workout type, start and end, pauses, set and recovery segments, and the timer's values, including the preset's name. On Apple Watch, also heart rate and active energy |
| Apple Health: what is read | iPhone: workouts Etunim saved, to avoid saving twice. Apple Watch: heart rate and active energy during a session |
| Permission wording | The four Health usage strings, word for word from `project.yml` |
| Your control | Turn off Save Sessions to Health, remove access in the Health app, delete workouts in Health |
| iPhone and Apple Watch | Timers and session events pass directly between your own paired devices |
| On your device | Presets and settings stay on the device and are removed when Etunim is deleted. Workouts already saved stay in Apple Health |
| Apple's services | Health data may sync through iCloud if you have that on. TestFlight and the App Store may give the developer crash reports if you share them with Apple |
| Questions | `support@snelson.us` |

You should read this page before it is published: App Review checks it against the app, because Etunim uses HealthKit.

### README

Lungan's structure: one-line description, links to the website, Support and Privacy, "Coming soon", and the note that this repository holds the website only and not the app's source.

### Site checks

- **Keep:** layout, local links and anchors, image alt text and sizes, store screenshots never loaded, dark images differ.
- **Remove:** the risk lines, the ban on "recording", and the templates comparison.
- **Change:** `USAGE_STRINGS` becomes Etunim's four Health strings; the app repo is found by `Packages/EtunimKit` in `../Etunim` or `../etunim`.
- **Add:** fail on leftover `Lungan`, `lungan-app`, `TelemetryDeck`, `6846287742` or `jFBnGsS9` (Lungan's App Store ID and TestFlight code) in any page, README or form.

### Publish

1. Merge to `development`, then to `main`.
2. Turn on Pages from `main`, folder `/`, with HTTPS enforced.
3. Set the repository's website field and upload the social preview (web UI only).
4. Follow up in `etunim`: #5 links the URL from Settings and App Store Connect.

**Done when** the three pages load on the live site, `node --test scripts/check-site.test.mjs` passes, and both pages read well in Light, Dark and at phone width.

---

## Phase 2: community

### Issue forms and Discussions

- `bug_report.yml`: devices are iPhone, Apple Watch, or both. Areas: main screen and rings; value pickers; recovery; presets and Quick Favorites; sounds and haptics; locked iPhone and notifications; Live Activity; Apple Watch; Apple Health; Settings; accessibility; other. Also ask for the timer's values and whether the iPhone was locked.
- `feature_request.yml`: reuse the area list from `etunim`'s form, and the "Do not build" list from its `AGENTS.md`.
- `website.yml`, `task.yml`, `config.yml`: adapt names, pages and links. Remove Lungan's references to `plans/build-lungan.md`.
- Every form says: never post Apple Health data.
- Discussions categories: Help & Q&A, Ideas (pre-issue), TestFlight feedback, and **Preset sharing** in place of Speech sharing (Duration, Reps, Sets, Recovery, and what it is for). Categories can only be created in GitHub's web UI, and each slug must match its template's file name.

### Issue sync

1. Copy `sync.mjs`, its tests and the workflows. Change the two repository names, the private-link patterns, the acknowledgement text, the user agent and the marker prefix to `etunim-sync`.
2. Create the labels in both repositories: `no-sync`, the five status labels, and `from-public` in `etunim` only.
3. **You** create two fine-grained tokens and store them with `gh secret set`: `ETUNIM_SYNC_TOKEN` in `etunim-app`, `ETUNIM_APP_SYNC_TOKEN` in `etunim`.
4. In `etunim`, add `sync-issues-to-public.yml` and `ISSUE-SYNC.md`, and extend `close-issues-on-development.yml` to run the sync for `from-public` issues, as Lungan's does.

**Limit until `etunim` has a release on `main`:** public issues still reach the private repo, and merging a fix into `development` still closes the public issue. `/public` replies and status labels set in the private repo will not come back until then.

**Done when** a test issue gets a private twin and an acknowledgement, and closing it closes both.

---

## Phase 3: screenshots

### In `etunim` (own issue and PR)

- Add a Debug-only launch argument that shows a chosen, fixed moment on iPhone and on Apple Watch. Every value on screen comes from the session clock, so freezing the clock gives the same picture each time. The Watch app has no launch arguments today and normally gets its timer from the iPhone, so it needs its own seeded timer.
- Add `scripts/make-screenshots.sh` and `scripts/make-header-asset.swift`, adapted from Lungan.
- **Do not copy Lungan's simulator pin.** It requires iPhone 18 Pro on iOS 27.2, but this Mac now has that model only on iOS 27.3.
- New files and launch arguments fall under that repo's "Ask before" rules.

### Shots

| iPhone | Apple Watch |
| --- | --- |
| `01-main` and `01-main-dark` | `01-ready` |
| `02-rings` (Rep 4/10, Set 2/3) | `02-rings` |
| `03-set-recovery` | `03-recovery` |
| `04-value-picker` | `04-controls` |
| `05-presets` | `05-complete` |
| `06-sounds` | |
| `07-complete` | |
| `08-lock-screen` (Live Activity; taken by hand if it cannot be scripted) | |

### In `etunim-app`

- Adapt `make-web-screenshots.sh`: iPhone copies at 460 x 1000; Watch copies sized from the captures; header at 1200 x 514.
- Add the Screenshots section, with iPhone and Apple Watch groups, and put `02-rings` near the top of the home page.

**Done when** two runs give the same images and the site checks pass.

---

## Phase 4: Help and wiki

### In `etunim`

The Help issue covers a `HelpView.swift` opened from Settings. For the wiki generator to read it, it must use Lungan's helpers (`section`, `topic`, `subhead`, `paragraph`, `bullets`, `steps`, `note`) with plain string literals, and an `AppLinks` enum for the website and privacy URLs. Do etunim #5 in the same change if you like: both add a link to Settings.

Proposed sections: What it is; Setting a timer; During a session; Recovery; Presets and Quick Favorites; Sounds and haptics; Locked iPhone; Apple Watch; Apple Health; Privacy.

### In `etunim-app`

- Port `scripts/wiki/` (generator, tests, fixture, `publish.sh`) and generate `wiki/`.
- Create the wiki's first page by hand in GitHub, then run `publish.sh`.
- Add "In-app Help" to Support, with the section list, and bring its wording in line with Help.

**Done when** the generator reads `HelpView.swift` with no errors and Support, Help and the wiki agree.

---

## Phases 5 to 7: beta, videos, release

- **TestFlight:** `testflight.html` with requirements, how to join, feedback and beta notes. Drop Lungan's library and usage data notes. Say that beta sessions are saved to Apple Health like any others.
- **Videos:** `videos.html` plus the hero video on the home page. Suggested first screencast: set a timer, start it, lock the iPhone, finish on Apple Watch. A new music license is needed; Lungan's Bensound code should not be reused without checking its terms.
- **App Store:** replace "Coming soon" with the badge and link on Home, README and TestFlight. Remove the Mac badge. Recheck every item in the next section.

## Claims to hold

Phase 1 may describe what the app is designed to do. It should not promise the following until the device checks (etunim #1, #2) pass:

| Claim | Why |
| --- | --- |
| "An alert at every rep while locked", without a limit | iOS allows 64 waiting notifications; the app uses about 60, roughly 30 minutes at 30-second reps |
| The Lock Screen rings change at every rep | Depends on the iPhone's workout session and Health access |
| Watch haptics with the wrist down for a whole session | Not yet tested on a Watch |
| The Watch works alone and catches up later | Not yet tested on devices |
| Exactly one workout per session | A small risk of duplicates is documented |
| Any timing accuracy or battery figure | Not measured on a device |

## Needs you

- Read the Privacy page before Phase 1 is published.
- Create the Discussions categories, both sync tokens, the first wiki page and the social preview upload.
- Provide the TestFlight link, the screencast and the App Store ID when they exist.
