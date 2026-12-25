# ShadeBook

The complete editable website is in `dist/`. It uses HTML, CSS and JavaScript. There is no package installation, compilation or backend.

## Before publishing

The default catalogue photos and source code, including the default rate of ₹23.50 per metre, will be accessible to anyone who can open the public site. A private Git repository keeps the repository private only. To avoid publishing your rate, change `price:23.5` in `dist/model.js` to `price:0` before uploading. You can then set your actual rate in your browser.

Keep personal backups and order files outside the project. Saved orders and changes are in each browser’s local storage. The ZIP contains the site and default catalogue only.

## Deploy on Render

1. Extract the ZIP and open the folder containing `render.yaml` and `dist/`.
2. Create a GitHub repository. Upload the folder contents so `dist/index.html` and `render.yaml` are directly accessible from the repository root. Commit your files.
3. At https://dashboard.render.com/ choose New → Static Site, connect the repository and select the branch you used.
4. Leave Root Directory blank. Enter `test -f dist/index.html` for Build Command and `dist` for Publish Directory.
5. Click Deploy Static Site. Once it is live, open the generated URL and check the catalogue and import buttons.

Alternatively, create a Render Blueprint using the included `render.yaml`. Use only one deployment method.

## Transfer existing data

Use Settings & backup → Export full backup on the original site in the browser that holds your data. On the new site choose Settings & backup → Restore from backup and select the JSON file. Restoring replaces existing data on the destination. Export any data there first. Verify the lists and prices before clearing the old browser data. Changes do not sync across browsers or domains.

## Local preview and updates

With Python installed, open a Windows terminal in the extracted folder and run `py -m http.server 8080 --bind 127.0.0.1 --directory dist`. Open http://localhost:8080 in your browser. Press Ctrl+C to stop the server.

Edit the files in `dist/` directly. When updating cached files, change the cache name in `dist/sw.js` to a new version and update its file list if necessary. Commit and push the changes to your connected branch. Keep the included font and icon licences.

Render documentation: https://render.com/docs/static-sites
