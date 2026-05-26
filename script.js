const drop = document.getElementById("drop");
const fileInput = document.getElementById("file");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const controls = document.getElementById("controls");
const skew = document.getElementById("skew");
const bend = document.getElementById("bend");
const mono = document.getElementById("mono");
const skewVal = document.getElementById("skewVal");
const bendVal = document.getElementById("bendVal");
const downloadBtn = document.getElementById("download");
const resetBtn = document.getElementById("reset");

let sourceImage = null;
let sourceCanvas = null;

drop.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) loadFile(file);
});

["dragenter", "dragover"].forEach((t) =>
  drop.addEventListener(t, (e) => {
    e.preventDefault();
    drop.classList.add("drag");
  })
);
["dragleave", "drop"].forEach((t) =>
  drop.addEventListener(t, (e) => {
    e.preventDefault();
    drop.classList.remove("drag");
  })
);
drop.addEventListener("drop", (e) => {
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) loadFile(file);
});

skew.addEventListener("input", render);
bend.addEventListener("input", render);
mono.addEventListener("change", render);

resetBtn.addEventListener("click", () => {
  sourceImage = null;
  sourceCanvas = null;
  canvas.hidden = true;
  controls.hidden = true;
  drop.hidden = false;
  fileInput.value = "";
});

downloadBtn.addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = "bent.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

function loadFile(file) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      sourceImage = img;
      prepareSource();
      drop.hidden = true;
      canvas.hidden = false;
      controls.hidden = false;
      render();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function prepareSource() {
  // downscale large images so the slicing stays smooth
  const maxDim = 1200;
  let w = sourceImage.naturalWidth;
  let h = sourceImage.naturalHeight;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  w = Math.round(w * scale);
  h = Math.round(h * scale);
  sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = w;
  sourceCanvas.height = h;
  const sctx = sourceCanvas.getContext("2d");
  sctx.drawImage(sourceImage, 0, 0, w, h);
}

function applyFilter(srcCanvas, style) {
  if (style === "none") return srcCanvas;
  const out = document.createElement("canvas");
  out.width = srcCanvas.width;
  out.height = srcCanvas.height;
  const octx = out.getContext("2d");
  octx.drawImage(srcCanvas, 0, 0);
  const data = octx.getImageData(0, 0, out.width, out.height);
  const px = data.data;
  if (style === "mono") {
    for (let i = 0; i < px.length; i += 4) {
      const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      px[i] = px[i + 1] = px[i + 2] = g;
    }
  } else if (style === "contrast") {
    for (let i = 0; i < px.length; i += 4) {
      const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      const c = g < 110 ? 0 : g > 165 ? 255 : (g - 110) * (255 / 55);
      px[i] = px[i + 1] = px[i + 2] = c;
    }
  }
  octx.putImageData(data, 0, 0);
  return out;
}

function render() {
  if (!sourceCanvas) return;
  const skewDeg = parseFloat(skew.value);
  const bendAmt = parseFloat(bend.value);
  skewVal.textContent = `${skewDeg}°`;
  bendVal.textContent = `${bendAmt}`;

  const filtered = applyFilter(sourceCanvas, mono.value);
  const srcW = filtered.width;
  const srcH = filtered.height;

  // skew shifts top edge left/right relative to bottom; bend curves the middle out
  const skewRad = (skewDeg * Math.PI) / 180;
  const skewShift = Math.tan(skewRad) * srcH; // total horizontal offset top vs bottom
  const bendShift = bendAmt; // pixels of curve at midpoint

  const pad = Math.ceil(Math.abs(skewShift) + Math.abs(bendShift)) + 8;
  const outW = srcW + pad * 2;
  const outH = srcH;

  canvas.width = outW;
  canvas.height = outH;
  ctx.clearRect(0, 0, outW, outH);

  // slice the image into thin horizontal rows; each row gets a horizontal
  // offset = linear skew(y) + quadratic bend(y).
  const sliceH = 2; // px per slice — small enough to look smooth
  for (let y = 0; y < srcH; y += sliceH) {
    const h = Math.min(sliceH, srcH - y);
    const t = y / srcH; // 0 at top, 1 at bottom
    // linear skew: top shifted by +skewShift, bottom by 0
    const linear = (1 - t) * skewShift;
    // quadratic bend: 0 at top & bottom, max at middle
    const bendY = 4 * t * (1 - t) * bendShift;
    const x = pad + linear + bendY;
    ctx.drawImage(filtered, 0, y, srcW, h, x, y, srcW, h);
  }
}
