# Dzienniczek

Aplikacja na Androida wspierająca terapię: SOS na głód, tabela myśli automatycznych, wieczorny dzienniczek objawów, wpadki, kartki z terapii (zdjęcia), podsumowanie na sesję, przypomnienia i kopia na Google Drive.

Dane są zapisywane tylko na telefonie (IndexedDB). Aplikacja niczego nie wysyła.

## Instalacja na telefonie

1. Każdy push na `main` buduje APK w GitHub Actions.
2. Na telefonie otwórz repozytorium → **Releases** → najnowszy `Dzienniczek N` → pobierz `.apk`.
3. Zainstaluj. Za pierwszym razem Android poprosi o zgodę na instalację z tego źródła.
4. Kolejne wersje instalują się na starej i dane zostają, bo APK jest podpisywany stałym kluczem z `ci/debug.keystore`.

## Rozwój

```bash
npm install
npm run dev      # podgląd w przeglądarce
npm run build
```

Stack: React + TypeScript (Vite), Dexie (IndexedDB), Capacitor 9 (lokalne powiadomienia, udostępnianie, pliki).
Projekt `android/` jest generowany w CI (`npx cap add android`), więc nie ma go w repozytorium.

## Gdzie co jest

- `src/data.ts` – objawy, emocje, odwracacze uwagi i powody przepisane z kartek.
- `src/screens/` – ekrany: `Home`, `Sos`, `EntryForm` (sytuacja i wpadka), `Diary`, `Tasks`, `Summary`, `Settings`.
- `src/native.ts` – przypomnienia, kopia zapasowa, udostępnianie.
- `.github/workflows/android.yml` – budowanie APK.
