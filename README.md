# Milk Tracker

An installable, offline-first milk log. Entries are stored in this browser on this device; they are not synced to a server.

## Run locally

Service workers and PWA installation require a secure context. For local use, serve this folder from `localhost` (opening `index.html` directly with `file://` will not enable offline support or installation).

With Python installed:

```sh
cd milk-tracker
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000), then use the browser's **Install app** option/menu. On Android, use the browser's **Install app** or **Add to Home screen** action. On iPhone/iPad, open in Safari and choose **Share → Add to Home Screen**.

The app shell is cached on first load, so it remains usable without a network connection after that initial visit. Your milk records are saved locally in the browser's storage.

Use the production log filters to view today's records, this week's records, or every saved record. **Download Excel** exports the currently filtered records to an `.xls` file that opens in Microsoft Excel or other spreadsheet applications.
