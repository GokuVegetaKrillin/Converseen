# Converseen (Web Edition)

Converseen is a batch image converter, resizer, rotator, and PDF/ICO page extractor adapted for the Node.js & React web runtime.

## Ported Features

- **Batch Image Queue**: Drag-and-drop files or folders, filter queue, check/uncheck/invert selection, and inspect image dimensions, file size, format, and DPI.
- **Image Conversion & Resizing**: Convert between PNG, JPEG, WebP, AVIF, TIFF, GIF, BMP, and ICO using **Sharp (libvips)** on the Express backend with configurable resampling filters, quality levels, lossless WebP, metadata stripping, DPI density, and background color replacement. When **Don't change the format** is selected, the original file extension spelling and case (for example, `.JPEG`) are preserved.
- **Transformations**: Rotate (+90°, -90°, 180°), flip (horizontally, vertically), and scale by percentage or pixels with aspect-ratio lock and `0`-priority auto-sizing.
- **Multipage Import**: Extract individual pages from PDF files (via **PDF.js**) and icon frames from Windows `.ico` files into the conversion queue.
- **Batch Export & Renaming**: Prefix/suffix (`#_copy`) and progressive numbering renaming, overwrite conflict handling, destination directory picker or **Image's directory** path preservation, individual file downloads, and `.zip` batch archive download.

## Building and Running on Zorin OS

Zorin OS is based on Ubuntu LTS, so you can build and run the application using Node.js 20+ (or Node.js 22):

1. **Install Node.js and build prerequisites** (if not already installed):

```bash
sudo apt update
sudo apt install -y curl build-essential
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

2. **Install application dependencies**:

```bash
npm install
```

3. **Quick Launch (Builds automatically if needed, starts server, opens browser)**:

```bash
chmod +x run-converseen.sh
./run-converseen.sh
```

4. **Or build and run manually**:

```bash
# Development mode (hot Vite + Express server)
npm run dev

# Production build & start
npm run build
npm start
```

5. **Open in your browser**:

Navigate to `http://localhost:3000/`. Using Chromium, Google Chrome, or Brave on Zorin OS also enables the **Choose directory** destination picker via the browser File System Access API. To stop the server from the UI, select **File > Exit**.
