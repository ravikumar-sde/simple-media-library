# SML (Simple Media Library)

SML is a MERN app that turns local video folders into an organized course library. Watch lectures in order with SRT or WebVTT subtitles, autoplay across modules, and resume where you left off. Videos stay on your device while MongoDB saves your progress.

![SML dashboard](preview.png)

## Run locally

Install Node.js 24 LTS with npm and run MongoDB Community Server locally. From the repository root run

```sh
npm ci
npm run dev
```

Open [SML](http://127.0.0.1:4388) in Chrome or Edge. Development uses Express with Vite middleware. Restart the process after changing server code. To run the production build instead, stop the dev server and run

```sh
npm run build
npm start
```

On Windows, double-click **Start SML.cmd** to install missing dependencies, build and open the app. Close its terminal to stop it.

Configuration is optional. Copy .env.example to .env to override PORT or MONGODB_URI. The default MongoDB database is lecturely at 127.0.0.1 on port 27017. Check [database health](http://127.0.0.1:4388/api/health) for a connected status. The app listens on loopback and has no accounts or authentication. Keep it local.

## Watch a course

SML opens on **Your Media**. The trash icon on a card removes it from the dashboard after confirmation. Files, browser folder handles and progress are retained so adding the same folder again can restore your place. Use **Add course** and select the parent folder of one course. For example, select Python in this layout.

```text
Python/
  01 Introduction/
    01 Welcome.mp4
    01 Welcome.en.srt
    02 Setup.mp4
  02 Variables/
    01 Types.webm
    01 Types.vtt
```

Each folder containing videos becomes a module. Use matching filenames for subtitles in the same directory. Click **CC** to select a track or choose **Off**. Video support depends on browser codecs. H.264 MP4 and WebM are good choices.

Click a dashboard card to resume. The most recently watched courses appear first. Open a course added with an older version once to populate its counts. Use the panel icon beside **Course content** to hide the list. The icon moves to the navbar so you can reopen it. The autoplay switch sits next to playback speed. Click the SML logo to return to the dashboard. On narrow screens the panel appears below the video. The sun or moon button switches themes. Theme, panel visibility and subtitle preferences are saved in your browser.

**My courses** reopens linked folders. The browser may request permission again. Browsers without directory handles require reselecting the folder after reload. Keep using the same browser profile and address because directory handles and course IDs are stored locally. Clearing site data can break the association with saved progress.

## Project layout and storage

- client/ contains the React dashboard, media player, folder scanner and browser storage.
- server/ contains Node.js and Express with the MongoDB driver. GET and PUT /api/progress/:id read and save course snapshots in the progress collection.
- tests/ contains unit tests and a browser integration test.

Media files are read in the browser. Progress includes relative lecture paths, playback positions, duration and completion. Browser storage keeps a copy, and the newest snapshot wins when opening a course. If MongoDB is offline, the app saves locally and retries on the next save. Configuring a remote MongoDB URI would send progress metadata there.

## Test

```sh
npm test
npm run build
npm run test:browser
```

The browser test needs Microsoft Edge, port 4399 and local MongoDB with permission to create and drop a temporary database. It generates silent video fixtures and checks playback, subtitles, autoplay, saved progress and mobile width.

## Push to your own GitHub repository

Create an empty repository on GitHub. From the project root, replace YOUR_USERNAME and YOUR_REPOSITORY with your details.

```sh
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

Keep course folders outside the repository. The ignore file excludes dependencies, build output, local environment files and common video and subtitle extensions.

