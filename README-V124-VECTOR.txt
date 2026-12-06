V124 embedded-vector PDF (revision 3)
Copy the seven website files over the current V124 project. Keep FONTKIT-NOTICES.txt with the project.
Run node build-version.cjs, then commit and push with GitHub Desktop.
No database, Admin Studio, or APK change is required.
This keeps release number 124 as requested. An existing V124 device may not show an update notification; reopen after the changed service worker installs. If it still shows the old viewer, verify deployment and service worker update before clearing any data.
Study Partner report: embedded Noto TrueType subset fonts, shaping for English, Sinhala and Tamil, vector paths for in-app preview up to 800%, automatic download request and auto-open. The only image in the sample PDF is the original logo. Initial font downloads require internet access to the public Noto font repository; no marks are sent to that host. Unsupported characters outside covered fonts can cause a clear report error. No PDF.js dependency; the mobile preview renders matching inline SVG vector outlines and desktop may use its native PDF viewer. Browser download policies may require Save PDF.
Verified Chromium generation with locally mocked font requests and 14/105 records, PDF font embedding and Sinhala/Tamil extraction, download/viewer and zoom, manifest hashes. Actual remote font retrieval, live site and real iPhone/Android not tested.
