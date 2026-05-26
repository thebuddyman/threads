# bend

A tiny, dependency-free web app: upload a photo, get a slanted + bent version
inspired by the Threads logo.

## Run

Just open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Controls

- **slant** — italic skew angle (top shifts left/right relative to bottom)
- **bend** — quadratic curve applied across the image height
- **style** — original, black & white, or high-contrast

Hit **download** to save the result as a PNG.
