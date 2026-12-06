# Hokejová časomíra

Závěrečný projekt do předmětu AP5PM.
Vypracoval: Matyáš Sapík (m_sapik)

Z důvodu, že možná budu chtít aplikaci použít ke své bakalářské práci jsem aplikaci implementoval sám.

## Popis

Mobilní aplikace pro hokejovou časomíru. Časomíru lze nastavit podle libosti, například počet třetin, délka třetin a názvy týmů. Poté se časomíra ovládá jednoduchými tlačítky, kterými lze spustit/zastavit hlavní čas, upravit hlavní čas, přidat/odebrat góly, měřit jednotlivým týmům tresty hráčů a také ukončení zápasu.

## Technologie

Ionic 9, Angular (standalone komponenty, signals), Capacitor 8,
Capacitor Preferences (ukládání historie), TypeScript.

## Sestavení a spuštění

#### V prohlížeči

npm ci
ionic serve

#### Na Android zařízení

ionic build
npx cap sync android
npx cap open android

## Struktura

- services/match.service.ts – stav zápasu, hodiny, tresty
- services/countdown-clock.ts – odpočet z časových razítek
- services/match-history.service.ts – ukládání historie
- home, timer, history – stránky

## APK

casomira.apk (odevzdání na Moodlu)
