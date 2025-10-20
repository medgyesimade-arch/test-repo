# Terv

Ez a terv a mellékelt Canva UI specifikáció alapján készült, és a Next.js projekt megvalósításának lépéseit tartalmazza. A terv célja, hogy a projekt reszponzív, hozzáférhető és teljesítmény-optimalizált legyen.

## Ellenőrzőlista

1. **HeroSection Implementálása**
   - **Elfogadási kritériumok**: 
     - Reszponzív kép, headline, CTA gomb
     - a11y: axe critical=0
     - perf: CLS<0.1, LCP<=2500ms
     - Reszponzív: 320/768/1024
   - **Mérhetőség**: Lighthouse, axe
   - **Érintett fájlok/mappák**: 
     - `components/home/hero-carousel.tsx` (M)
     - `styles/globals.css` (S)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Kép optimalizálás hiánya
     - Visszagurítás: Alapértelmezett kép használata

2. **FeaturedGrid Implementálása**
   - **Elfogadási kritériumok**: 
     - Kártyák, hover állapotok, lazy loading képek
     - a11y: axe critical=0
     - perf: CLS<0.1, LCP<=2500ms
     - Reszponzív: 320/768/1024
   - **Mérhetőség**: Lighthouse, axe
   - **Érintett fájlok/mappák**: 
     - `components/home/category-grid.tsx` (M)
     - `styles/globals.css` (S)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Hover állapotok nem megfelelő működése
     - Visszagurítás: Hover állapotok eltávolítása

3. **Newsletter Implementálása**
   - **Elfogadási kritériumok**: 
     - Email mező, validáció, sikeres toast
     - a11y: axe critical=0
     - perf: CLS<0.1, LCP<=2500ms
     - Reszponzív: 320/768/1024
   - **Mérhetőség**: Lighthouse, axe
   - **Érintett fájlok/mappák**: 
     - `components/home/newsletter-signup.tsx` (M)
     - `components/ui/toast.tsx` (S)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Email validáció hibás működése
     - Visszagurítás: Validáció eltávolítása

4. **Teljesítmény Optimalizálás**
   - **Elfogadási kritériumok**: 
     - perf: CLS<0.1, LCP<=2500ms
   - **Mérhetőség**: Lighthouse
   - **Érintett fájlok/mappák**: 
     - `next.config.mjs` (S)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Teljesítmény romlása
     - Visszagurítás: Optimalizálási beállítások visszaállítása

5. **Hozzáférhetőség Ellenőrzése**
   - **Elfogadási kritériumok**: 
     - a11y: axe critical=0
   - **Mérhetőség**: axe
   - **Érintett fájlok/mappák**: 
     - `components/` (L)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Hozzáférhetőségi hibák
     - Visszagurítás: Hozzáférhetőségi javítások visszavonása

6. **Reszponzivitás Ellenőrzése**
   - **Elfogadási kritériumok**: 
     - Reszponzív: 320/768/1024
   - **Mérhetőség**: Manuális tesztelés különböző eszközökön
   - **Érintett fájlok/mappák**: 
     - `styles/globals.css` (S)
   - **Kockázatok és visszagurítási terv**: 
     - Kockázat: Reszponzív hibák
     - Visszagurítás: CSS módosítások visszavonása

Ez a terv biztosítja, hogy a projekt megfeleljen a specifikációknak, és a felhasználói élmény optimalizált legyen minden eszközön.