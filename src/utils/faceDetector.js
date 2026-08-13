import * as blazeface from "@tensorflow-models/blazeface";
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-webgl";

let modelPromise = null;

async function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      await tf.ready();
      return await blazeface.load();
    })();
  }
  return modelPromise;
}

/**
 * Analyzes human skin color and texture in the central face region.
 * Distinguishes human skin from animal fur (orangutan/ape/monkey/pets) and inanimate objects.
 */
function checkHumanSkinToneAndTexture(imgElement, faceBox) {
  try {
    const canvas = document.createElement("canvas");
    const imgWidth = imgElement.naturalWidth || imgElement.width || 500;
    const imgHeight = imgElement.naturalHeight || imgElement.height || 500;
    canvas.width = imgWidth;
    canvas.height = imgHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return true;

    ctx.drawImage(imgElement, 0, 0, imgWidth, imgHeight);

    // Sample central 65% of the detected face box
    const marginX = faceBox.width * 0.18;
    const marginY = faceBox.height * 0.15;
    const sampleX = Math.max(0, Math.floor(faceBox.x + marginX));
    const sampleY = Math.max(0, Math.floor(faceBox.y + marginY));
    const sampleW = Math.min(imgWidth - sampleX, Math.floor(faceBox.width * 0.64));
    const sampleH = Math.min(imgHeight - sampleY, Math.floor(faceBox.height * 0.70));

    if (sampleW <= 4 || sampleH <= 4) return false;

    const imageData = ctx.getImageData(sampleX, sampleY, sampleW, sampleH);
    const data = imageData.data;
    let skinPixels = 0;
    const totalPixels = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // YCbCr color transformation
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      // Human skin color rules (valid across all human skin tones)
      const isSkinRGB =
        r > 40 &&
        g > 28 &&
        b > 15 &&
        r > g &&
        r > b &&
        Math.max(r, g, b) - Math.min(r, g, b) > 12;

      const isSkinYCbCr = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;

      if (isSkinRGB && isSkinYCbCr) {
        skinPixels++;
      }
    }

    const skinRatio = skinPixels / totalPixels;
    // Human face central area is at least 22% skin pixels.
    // Orangutans, monkeys (dense fur), pets, objects have < 15% skin pixels.
    return skinRatio >= 0.22;
  } catch (err) {
    console.error("Skin texture check error:", err);
    return true; // fallback
  }
}

/**
 * Validates whether a BlazeFace prediction strictly matches a human face.
 */
function isHumanFace(pred, imgWidth, imgHeight, imgElement) {
  // 1. Strict Probability / Confidence Check (>= 0.88)
  const prob = Array.isArray(pred.probability)
    ? pred.probability[0]
    : pred.probability;

  if (typeof prob === "number" && prob < 0.88) {
    return false;
  }

  const topLeft = pred.topLeft;
  const bottomRight = pred.bottomRight;
  const width = bottomRight[0] - topLeft[0];
  const height = bottomRight[1] - topLeft[1];

  // 2. Aspect Ratio Check (Human faces are upright oval, width/height ~ 0.5 to 1.35)
  const aspectRatio = width / height;
  if (aspectRatio < 0.48 || aspectRatio > 1.35) {
    return false;
  }

  // 3. Minimum Face Size Check
  if (width < imgWidth * 0.04 || height < imgHeight * 0.04) {
    return false;
  }

  const faceBox = {
    x: topLeft[0],
    y: topLeft[1],
    width,
    height,
  };

  // 4. Landmark Geometry Check (Eyes, Nose, Mouth alignment & Eye-Distance Ratio)
  if (pred.landmarks && pred.landmarks.length >= 4) {
    const rightEye = pred.landmarks[0]; // [x, y]
    const leftEye = pred.landmarks[1];  // [x, y]
    const nose = pred.landmarks[2];     // [x, y]
    const mouth = pred.landmarks[3];    // [x, y]

    const eyeDist = Math.hypot(leftEye[0] - rightEye[0], leftEye[1] - rightEye[1]);

    // Eye distance vs Face Width (Human faces: 0.24 <= eyeDist / width <= 0.65)
    // Orangutans with large cheek flanges have very small eyeDist / width (< 0.20)
    const eyeRatio = eyeDist / width;
    if (eyeRatio < 0.23 || eyeRatio > 0.68) {
      return false;
    }

    const avgEyeY = (rightEye[1] + leftEye[1]) / 2;
    const mouthY = mouth[1];

    if (mouthY <= avgEyeY) {
      return false;
    }
  }

  // 5. Human Skin Tone & Texture Analysis (Filters out orangutans, monkeys, animals, objects)
  const hasHumanSkin = checkHumanSkinToneAndTexture(imgElement, faceBox);
  if (!hasHumanSkin) {
    return false;
  }

  return true;
}

/**
 * Detect human faces in an image URL / dataURL
 * @param {string} imageSrc Data URL or image URL
 * @returns {Promise<{ status: 'VALID' | 'NO_FACE' | 'MULTIPLE_FACES', faces: Array, faceBox?: Object, message: string }>}
 */
export async function detectFacesInImage(imageSrc) {
  try {
    const model = await loadModel();

    const imgElement = document.createElement("img");
    imgElement.crossOrigin = "anonymous";
    imgElement.src = imageSrc;

    await new Promise((resolve, reject) => {
      imgElement.onload = () => resolve();
      imgElement.onerror = (err) => reject(err);
    });

    const imgWidth = imgElement.naturalWidth || imgElement.width;
    const imgHeight = imgElement.naturalHeight || imgElement.height;

    const rawPredictions = await model.estimateFaces(imgElement, false);

    if (!rawPredictions || rawPredictions.length === 0) {
      return {
        status: "NO_FACE",
        faces: [],
        message: "Face is not clearly visible or please upload your clear pic to continue",
      };
    }

    // Filter predictions strictly for human faces using multi-layer verification
    const validHumanFaces = rawPredictions.filter((pred) =>
      isHumanFace(pred, imgWidth, imgHeight, imgElement)
    );

    if (validHumanFaces.length === 0) {
      return {
        status: "NO_FACE",
        faces: [],
        message: "Face is not clearly visible or please upload your clear pic to continue",
      };
    }

    if (validHumanFaces.length > 1) {
      return {
        status: "MULTIPLE_FACES",
        faces: validHumanFaces,
        message: "Multiple persons are not allowed in a single photo. Please upload a photo with only one person.",
      };
    }

    // Exactly 1 valid human face
    const pred = validHumanFaces[0];
    const topLeft = pred.topLeft;
    const bottomRight = pred.bottomRight;

    const x = topLeft[0];
    const y = topLeft[1];
    const width = bottomRight[0] - topLeft[0];
    const height = bottomRight[1] - topLeft[1];

    const faceBox = {
      x,
      y,
      width,
      height,
      imgWidth,
      imgHeight,
    };

    return {
      status: "VALID",
      faces: [faceBox],
      faceBox,
      message: "Human face clearly detected!",
    };
  } catch (error) {
    console.error("Face detection error:", error);
    return {
      status: "NO_FACE",
      faces: [],
      message: "Face is not clearly visible or please upload your clear pic to continue",
    };
  }
}
