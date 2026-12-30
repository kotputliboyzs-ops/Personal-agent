# Katran Android APK (Release Build Guide)

GitHub par push karte hi aapka signed **Release APK (`katran.apk`)** automatically build ho jata hai.

## Steps

1. **App ko Publish karein** — AI Studio mein **Publish** button se app deploy karein aur uska live `https://...` URL copy karein.
2. **Backend URL set karein (ek baar)** —
   - Option A (Recommended): GitHub repo → **Settings → Secrets and variables → Actions → Variables** mein `API_BASE_URL` = aapka published `https://...` URL (bina trailing slash).
   - Option B: Phone mein `katran.apk` install karke **Options → Server URL** (ya server connect box) mein URL paste karke **Save** dabayein.
3. **APK Download karein** —
   - GitHub repo → **Actions → Build Android APK**.
   - Complete hone par **Artifacts → `katran-android-apk`** download karein, unzip karein, aur **`katran.apk`** phone mein install karein.
