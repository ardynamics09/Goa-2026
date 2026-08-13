import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import { getCroppedImg } from "../utils/cropImage";

export default function ImageCropperModal({
  imageSrc,
  faceBox,
  onSave,
  onCancel,
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropCompleteInternal = useCallback((croppedArea, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleAutoCrop = () => {
    if (!faceBox || !faceBox.imgWidth || !faceBox.imgHeight) {
      setCrop({ x: 0, y: 0 });
      setZoom(1.4);
      return;
    }

    const { x, y, width, height, imgWidth, imgHeight } = faceBox;

    const faceCenterX = x + width / 2;
    const faceCenterY = y + height / 2;

    const imgCenterX = imgWidth / 2;
    const imgCenterY = imgHeight / 2;

    const targetCropSize = Math.max(width, height) * 2.2;
    const minImgDim = Math.min(imgWidth, imgHeight);

    let targetZoom = minImgDim / Math.max(targetCropSize, 1);
    targetZoom = Math.min(Math.max(targetZoom, 1), 3);

    const cropX = (imgCenterX - faceCenterX) * (targetZoom / (imgWidth / 2)) * 50;
    const cropY = (imgCenterY - faceCenterY) * (targetZoom / (imgHeight / 2)) * 50;

    setZoom(targetZoom);
    setCrop({
      x: Math.min(Math.max(cropX, -100), 100),
      y: Math.min(Math.max(cropY, -100), 100),
    });
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 1));
  };

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const handleConfirmSave = async () => {
    if (!croppedAreaPixels) return;
    try {
      setIsProcessing(true);
      const croppedDataUrl = await getCroppedImg(imageSrc, croppedAreaPixels);
      onSave(croppedDataUrl);
    } catch (err) {
      console.error("Error cropping image:", err);
      alert("Failed to crop image. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="inline-cropper-wrapper">
      {/* HEADER */}
      <div className="inline-cropper-header">
        <span className="cropper-title-badge">✓ FACE DETECTED</span>

        {faceBox && (
          <button
            type="button"
            className="auto-crop-btn"
            onClick={handleAutoCrop}
            title="Auto-center around face"
          >
            ⚡ AUTO CROP
          </button>
        )}
      </div>

      {/* CROPPER CANVAS STAGE */}
      <div className="inline-cropper-stage">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={1}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropCompleteInternal}
          showGrid={true}
          cropShape="rect"
        />
      </div>

      {/* CONTROLS */}
      <div className="inline-cropper-controls">
        <div className="zoom-control-group">
          <span className="control-label">ZOOM</span>
          <button
            type="button"
            className="zoom-step-btn"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
          >
            -
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="zoom-slider"
          />
          <button
            type="button"
            className="zoom-step-btn"
            onClick={handleZoomIn}
            disabled={zoom >= 3}
          >
            +
          </button>
          <span className="zoom-percentage">
            {Math.round(zoom * 100)}%
          </span>
        </div>

        {/* ACTION BUTTONS */}
        <div className="cropper-btn-row">
          <button
            type="button"
            className="cropper-btn secondary"
            onClick={handleReset}
          >
            ↺ RESET
          </button>
          <button
            type="button"
            className="cropper-btn cancel"
            onClick={onCancel}
          >
            ✕ CANCEL
          </button>
        </div>

        <button
          type="button"
          className="cropper-btn primary confirm-btn"
          onClick={handleConfirmSave}
          disabled={isProcessing}
        >
          {isProcessing ? "PROCESSING..." : "CONFIRM PHOTO ✓"}
        </button>
      </div>
    </div>
  );
}
