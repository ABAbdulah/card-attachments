# CardSweep

Find every subscription charging your card from a bank statement, with no bank login.

- [PLAN.md](PLAN.md): product plan
- [TASKS.md](TASKS.md): tasks by phase, with status
- [DESIGN.md](DESIGN.md): design guide

## Layout

- `mobile/`: React Native CLI app (TypeScript, no Expo)
- `backend/`: Node.js + Express API with Prisma and PostgreSQL
- `docker-compose.yml`: local Postgres on port 5440
- `statements/`: your real statements for testing. Git-ignored; never commit it.

## Run the backend

```sh
docker compose up -d          # local Postgres
cd backend
cp .env.example .env          # first time only
npm install
npx prisma migrate deploy     # create tables
npm run db:seed               # merchant catalog
npm run dev                   # http://localhost:3010/health/ready
```

Checks: `npm test` (needs the `subtrack_test` database: `docker compose exec postgres psql -U subtrack -c "CREATE DATABASE subtrack_test;"` once, then `DATABASE_URL=postgresql://subtrack:subtrack@localhost:5440/subtrack_test npx prisma migrate deploy`), `npm run typecheck`.

Without `RESEND_API_KEY` the sign-up and password reset codes are printed in the API log and shown in the app (development only).

Try the detector on a statement without the app:

```sh
npx tsx scripts/spike.ts ../statements/<file>.pdf
```

## Run the app (Android)

On Windows, install a newer CMake once so native builds do not hit the 260-character path limit (the build picks it up automatically):

```sh
sdkmanager "cmake;3.31.6"
```

Start an emulator from Android Studio's Device Manager, then:

```sh
cd mobile
npm install
npm start                     # Metro, keep it running
npm run android               # in a second terminal
```

The app reaches the local API at `localhost:3010` through `adb reverse tcp:3010 tcp:3010` (`npm run android` sets it up; run it again after reconnecting a phone or restarting the emulator). If port 8081 is taken by another project, run `npm start -- --port 8088` and also run `adb reverse tcp:8081 tcp:8088`.

After a native change (app icon, manifest, Gradle, `app.json`, a new native package), rebuild and reinstall on a connected phone from the repo root:

```sh
python scripts/install_phone.py
```

Checks: `npm test`, `npm run typecheck`, `npm run lint`.

iOS builds need macOS; see the development setup section in PLAN.md.

## Release build (Android)

Use the release script. It writes the AdMob ids to `mobile/app.json`, raises `versionCode`, builds, checks the signature and copies the result to `mobile/release/`:

```sh
python scripts/play_release.py --test                                   # APK with Google's test ads, for your own phone
python scripts/play_release.py --admob-app-id <id> --banner-id <id> --interstitial-id <id> --rewarded-id <id>   # first store build
python scripts/play_release.py --version-name 1.1                       # later store builds
```

Upload the `.aab` to Google Play. The script also works for other React Native CLI apps: add `--app <folder>`. Store builds stop while `mobile/src/config.ts` still has test or placeholder server addresses.

The same builds without the script:

```sh
cd mobile/android
./gradlew assembleRelease      # app/build/outputs/apk/release/app-release.apk
./gradlew bundleRelease        # .aab for Google Play
```

Release builds are signed with the upload key in `mobile/android/app/subtrack-upload.keystore`; its password is in `mobile/android/keystore.properties`. Both are git-ignored. **Back them up somewhere safe** (a password manager): without them you cannot ship updates under the same Play listing until Google resets the upload key.

A release build talks to `PROD_API_URL` in `mobile/src/config.ts`, the API on Railway.

## Backend on Railway

The API and its Postgres database run in the Railway project **cardsweep** (Singapore): <https://cardsweep-api-production.up.railway.app>. The database is reachable only from inside the project.

Deploy a new version from the repo root. It uploads committed files only, so private files in the folder can never go along:

```sh
python scripts/deploy_backend.py
```

Each deploy builds the API, runs migrations and the catalog seed, and checks `/health/ready`. If a step fails, the old version keeps running. These steps are set on the service in Railway, because uploads from the command line ignored `backend/railway.json`. Change both together.

| Variable on `cardsweep-api` | State |
|---|---|
| `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV=production` | Set |
| `RESEND_API_KEY`, `EMAIL_FROM` | Not set. Until then "Forgot your password?" says it is not switched on |
| `ANTHROPIC_API_KEY` | Not set. Until then only SadaPay PDFs, simple PDF tables and CSV files can be read |
| `REVENUECAT_API_KEY`, `REVENUECAT_WEBHOOK_SECRET` | Not set. Needed to sell Pro. Point a RevenueCat webhook at `<API URL>/billing/revenuecat` with the secret as its Authorization header |

No file storage is needed: a statement is read in memory and dropped. Only the card payments found in it are saved.

The privacy policy and terms are live at `<API URL>/privacy` and `<API URL>/terms`. Fill in the placeholders in `backend/legal/` before a store release.
