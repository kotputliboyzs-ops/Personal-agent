# Katran Studio Android APK

GitHub par push karte hi aapka signed **Release APK (`katran-studio.apk`)** custom **Katran Studio** naam aur logo ke saath build ho jata hai.

## Steps

1. **App ko Publish karein** — AI Studio mein **Publish** button se app deploy karein aur live `https://...` URL copy karein.
2. **Server URL connect karein (ek baar)** —
   - Option A: GitHub repo → **Settings → Secrets and variables → Actions → Variables** mein `API_BASE_URL` = aapka published `https://...` URL daalein.
   - Option B: Phone mein `katran-studio.apk` khol kar **Save URL** box (ya **Options → Server URL**) mein URL paste karke save karein.
3. **APK Download karein** — GitHub → **Actions → Build Android APK → Artifacts → `katran-studio-apk`**.
