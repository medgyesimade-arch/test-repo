# Terv

Ez a terv a mellékelt Canva UI specifikáció alapján készült, és egy Next.js projekt megvalósításához szükséges lépéseket tartalmazza. A terv célja, hogy a projekt reszponzív, hozzáférhető és teljesítmény-optimalizált legyen.

## Ellenőrzőlista

### 1. HeroSection Implementálása
- **Elfogadási kritériumok**: 
  - Reszponzív kép, headline, CTA gomb.
  - a11y: axe critical=0.
  - perf: CLS<0.1, LCP<=2500ms.
- **Mérhetőség**: Lighthouse, axe.
- **Érintett fájlok/mappák**: 
  - `components/home/hero-carousel.tsx` (M).
  - `app/layout.tsx` (S).
- **Kockázatok**: 
  - Kép optimalizálás hiánya. 
  - **Visszagurítási terv**: Visszaállítás az előző stabil verzióra.

### 2. FeaturedGrid Implementálása
- **Elfogadási kritériumok**: 
  - Kártyák, hover állapotok, lazy loading képek.
  - a11y: axe critical=0.
  - perf: CLS<0.1, LCP<=2500ms.
- **Mérhetőség**: Lighthouse, axe.
- **Érintett fájlok/mappák**: 
  - `components/home/category-grid.tsx` (M).
- **Kockázatok**: 
  - Hover állapotok nem megfelelő működése.
  - **Visszagurítási terv**: Hover állapotok kikapcsolása.

### 3. Newsletter Szolgáltatás Implementálása
- **Elfogadási kritériumok**: 
  - Email mező, validáció, sikeres visszajelzés.
  - a11y: axe critical=0.
  - perf: CLS<0.1, LCP<=2500ms.
- **Mérhetőség**: Lighthouse, axe.
- **Érintett fájlok/mappák**: 
  - `components/home/newsletter-signup.tsx` (M).
- **Kockázatok**: 
  - Email validáció hibái.
  - **Visszagurítási terv**: Validáció kikapcsolása.

### 4. Reszponzív Design Ellenőrzése
- **Elfogadási kritériumok**: 
  - Reszponzív 320/768/1024.
- **Mérhetőség**: Lighthouse.
- **Érintett fájlok/mappák**: 
  - `globals.css` (S).
- **Kockázatok**: 
  - Reszponzív hibák különböző eszközökön.
  - **Visszagurítási terv**: CSS visszaállítása.

### 5. Teljesítmény Optimalizálás
- **Elfogadási kritériumok**: 
  - perf: CLS<0.1, LCP<=2500ms.
- **Mérhetőség**: Lighthouse.
- **Érintett fájlok/mappák**: 
  - `next.config.mjs` (S).
- **Kockázatok**: 
  - Teljesítmény csökkenés.
  - **Visszagurítási terv**: Optimalizációk visszavonása.

### 6. Hozzáférhetőség Ellenőrzése
- **Elfogadási kritériumok**: 
  - a11y: axe critical=0.
- **Mérhetőség**: axe.
- **Érintett fájlok/mappák**: 
  - `components/ui/` (L).
- **Kockázatok**: 
  - Hozzáférhetőségi hibák.
  - **Visszagurítási terv**: Hozzáférhetőségi javítások visszavonása.

### 7. Tesztelés és Hibajavítás
- **Elfogadási kritériumok**: 
  - Minden funkció megfelelően működik.
- **Mérhetőség**: Vitest.
- **Érintett fájlok/mappák**: 
  - `tests/` (L).
- **Kockázatok**: 
  - Tesztelési hibák.
  - **Visszagurítási terv**: Tesztelési környezet visszaállítása.

Ez a terv biztosítja, hogy a projekt megfeleljen a specifikációknak, és a felhasználói élmény optimalizált legyen.