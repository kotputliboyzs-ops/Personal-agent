# Katran Android APK (GitHub Actions Guide)

GitHub par push karte hi aapka **Android APK (`katran-debug.apk`)** automatically build ho jayega.

## Steps

1. **GitHub par push karein** — Chat mein diye **GitHub** button se is app ko apne GitHub repo mein push karein.
2. **Backend URL set karein (Important)** — APK ko server se connect karne ke liye:
   - App ko pehle AI Studio se **Publish** karein aur uska URL copy karein.
   - GitHub repo → **Settings → Secrets and variables → Actions → Variables** mein `API_BASE_URL` add karein (value: aapka published `https://...` URL, bina trailing slash ke).
   - *(Optional: Manual run ke waqt bhi `api_base_url` box mein URL daal sakte hain.)*
3. **APK Download karein** —
   - GitHub repo → **Actions** tab kholein.
   - **Build Android APK** workflow chalne dein (ya **Run workflow** dabayein).
   - Complete hone ke baad neeche **Artifacts** section se **`katran-android-apk`** download karein, unzip karein aur `katran-debug.apk` apne phone mein install karein.

> Note: Gemini API key server par hi safe rehti hai — APK ke andar koi secret key store nahi hoti.
