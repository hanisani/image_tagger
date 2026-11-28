let modelPromise;

function loadModel() {
  if (!modelPromise) {
    modelPromise = import("https://esm.sh/@tensorflow-models/mobilenet@2.1.1")
      .then((mobilenet) => mobilenet.load({ version: 2, alpha: 0.5 }))
      .catch((error) => {
        modelPromise = null;
        throw error;
      });
  }
  return modelPromise;
}

function nameColor(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2 / 255;
  const delta = max - min;
  if (delta < 18) {
    if (lightness < 0.2) return "black";
    if (lightness > 0.82) return "white";
    return "gray";
  }

  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;

  if (lightness < 0.16) return "black";
  if (hue < 15 || hue >= 345) return lightness < 0.35 ? "brown" : "red";
  if (hue < 42) return lightness < 0.4 ? "brown" : "orange";
  if (hue < 70) return lightness < 0.35 ? "brown" : "yellow";
  if (hue < 165) return "green";
  if (hue < 200) return "teal";
  if (hue < 255) return "blue";
  if (hue < 320) return lightness > 0.72 ? "pink" : "purple";
  return "pink";
}

export function dominantColor(image) {
  const canvas = document.createElement("canvas");
  const size = 40;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);
  let pixels;
  try {
    pixels = context.getImageData(0, 0, size, size).data;
  } catch {
    return [];
  }

  const counts = new Map();
  for (let index = 0; index < pixels.length; index += 16) {
    const alpha = pixels[index + 3];
    if (alpha < 200) continue;
    const name = nameColor(pixels[index], pixels[index + 1], pixels[index + 2]);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] < 8) return [];
  return [ranked[0][0]];
}

export async function analyzeImage(image) {
  const model = await loadModel();
  const predictions = await model.classify(image, 5);
  return {
    predictions: predictions.map((prediction) => ({
      label: prediction.className,
      score: prediction.probability,
    })),
    colors: dominantColor(image),
  };
}
