import { useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { QRCodeSVG } from "qrcode.react";
import heic2any from "heic2any";
import { detectFacesInImage } from "./utils/faceDetector";
import ImageCropperModal from "./components/ImageCropperModal";
import "./App.css";
import "./theme-goa.css";

const BUILDER_TITLES = [
  "THE SHIPPER",
  "THE SYSTEMS ALCHEMIST",
  "THE PRODUCT HACKER",
  "THE CODE ARCHITECT",
  "THE BUILD MACHINE",
  "THE STACK WIZARD",
  "THE PROTOTYPE PILOT",
  "THE DIGITAL NOMAD",
];

function generateBuilderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let id = "HH26-";

  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }

  return id;
}

function getBuilderTitle(role = "") {
  const value = role.toLowerCase();

  if (value.includes("product")) return "THE PRODUCT HACKER";
  if (value.includes("data")) return "THE DATA ALCHEMIST";
  if (value.includes("frontend")) return "THE INTERFACE BUILDER";
  if (value.includes("backend")) return "THE SYSTEMS ALCHEMIST";
  if (value.includes("ai") || value.includes("ml"))
    return "THE MODEL TAMER";
  if (value.includes("design"))
    return "THE EXPERIENCE ARCHITECT";
  if (value.includes("founder"))
    return "THE SHIPPER";
  if (value.includes("developer"))
    return "THE CODE ARCHITECT";

  return BUILDER_TITLES[
    Math.floor(Math.random() * BUILDER_TITLES.length)
  ];
}


const shareCredential = async (credential) => {
  const shareData = {
    title: "My Hacker House Goa 2026 Builder Credential",
    text: `I just created my Hacker House Goa 2026 Builder Credential ⚡ #FrameInGoa`,
    url: window.location.href,
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    const shareText =
      `${shareData.text}\n${shareData.url}`;

    await navigator.clipboard.writeText(shareText);

    alert("Share link copied! You can paste it anywhere.");
  } catch (error) {
    if (error?.name === "AbortError") {
      return;
    }

    try {
      const shareText =
        `${shareData.text}\n${shareData.url}`;

      await navigator.clipboard.writeText(shareText);

      alert("Share link copied!");
    } catch {
      alert("Unable to share right now. Please copy the link manually.");
    }
  }
};


function App() {
  const [step, setStep] = useState("upload");
  const [format, setFormat] = useState("card");

  const [photo, setPhoto] = useState(null);
  const [rawImage, setRawImage] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [faceValidation, setFaceValidation] = useState({
    status: "IDLE",
    message: "",
    faceBox: null,
  });
  const [showCropper, setShowCropper] = useState(false);
  const [dragging, setDragging] = useState(false);

  const [form, setForm] = useState({
    name: "",
    nickname: "",
    role: "",
    github: "",
    linkedin: "",
    twitter: "",
    group: "",
    members: "",
  });

  const [builderId, setBuilderId] = useState("");
  const [builderTitle, setBuilderTitle] = useState("");

  const passRef = useRef(null);

  const updateForm = (field, value) => {
    setForm((old) => ({
      ...old,
      [field]: value,
    }));
  };

  /* =========================
     PHOTO & FACE SCANNING
  ========================= */

  const handleFile = async (file) => {
    if (!file) return;

    try {
      let finalFile = file;

      const isHEIC =
        file.type === "image/heic" ||
        file.type === "image/heif" ||
        file.name.toLowerCase().endsWith(".heic") ||
        file.name.toLowerCase().endsWith(".heif");

      if (isHEIC) {
        const converted = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.9,
        });

        finalFile = Array.isArray(converted)
          ? converted[0]
          : converted;
      }

      const validTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!validTypes.includes(finalFile.type)) {
        alert("Please upload JPG, PNG, WEBP or HEIC.");
        return;
      }

      const reader = new FileReader();

      reader.onload = async (event) => {
        const dataUrl = event.target.result;
        setRawImage(dataUrl);
        setPhoto(null);
        setIsScanning(true);
        setFaceValidation({
          status: "SCANNING",
          message: "Scanning photo for face...",
          faceBox: null,
        });

        try {
          const result = await detectFacesInImage(dataUrl);
          setIsScanning(false);
          setFaceValidation(result);

          if (result.status === "VALID") {
            setPhoto(dataUrl);
            setShowCropper(true);
          } else {
            setPhoto(null);
          }
        } catch (err) {
          console.error(err);
          setIsScanning(false);
          setFaceValidation({
            status: "NO_FACE",
            message: "Face is not clearly visible or please upload your clear pic to continue",
            faceBox: null,
          });
        }
      };

      reader.readAsDataURL(finalFile);
    } catch (error) {
      console.error(error);
      setIsScanning(false);
      alert("Could not read this image. Please try another photo.");
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  };

  /* =========================
     GENERATE
  ========================= */

  const generateCredential = () => {
    if (!photo) {
      alert("Please upload a photo first.");
      return;
    }

    if (format === "card") {
      if (!form.name.trim()) {
        alert("Please enter your name.");
        return;
      }

      if (!form.role.trim()) {
        alert("Please enter your stack / role.");
        return;
      }
    }

    const id = generateBuilderId();

    setBuilderId(id);

    setBuilderTitle(
      format === "pfp"
        ? "THE GOA BUILDER"
        : getBuilderTitle(form.role)
    );

    setStep("result");
  };

  /* =========================
     VERIFICATION URL
  ========================= */

  const verificationUrl = useMemo(() => {
    const params = new URLSearchParams();

    params.set("verify", builderId);
    params.set("name", form.name || "GOA BUILDER");
    params.set("role", form.role || "BUILDER");

    if (form.group) {
      params.set("group", form.group);
    }

    return `${window.location.origin}/?${params.toString()}`;
  }, [
    builderId,
    form.name,
    form.role,
    form.group,
  ]);

  /* =========================
     DOWNLOAD
  ========================= */

  const downloadPass = async () => {
    if (!passRef.current) return;

    try {
      const canvas = await html2canvas(passRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#090909",
        logging: false,
      });

      const image = canvas.toDataURL("image/png");

      const link = document.createElement("a");

      link.href = image;

      link.download =
        format === "card"
          ? `${builderId}-HH-GOA-ID.png`
          : `${builderId}-HH-GOA-PFP.png`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(error);
      alert("Could not generate the image. Please try again.");
    }
  };

  /* =========================
     X SHARE
  ========================= */

  const shareToX = () => {
    const caption =
      format === "card"
        ? `Just built my Hacker House Goa 2026 Builder ID ⚡

${builderTitle}
${builderId}

#FrameInGoa`
        : `Just framed my profile for Hacker House Goa 2026 ⚡

${builderId}

#FrameInGoa`;

    const twitterUrl =
      "https://twitter.com/intent/tweet?text=" +
      encodeURIComponent(caption);

    window.open(
      twitterUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  /* =========================
     SHARE
  ========================= */

  const nativeShare = async () => {
    if (!navigator.share) {
      shareToX();
      return;
    }

    try {
      await navigator.share({
        title: "Hacker House Goa 2026",
        text: `My Hacker House Goa Builder Credential — ${builderId} #FrameInGoa`,
        url: verificationUrl,
      });
    } catch {
      console.log("Share cancelled.");
    }
  };

  /* =========================
     RESET
  ========================= */

  const generateAnother = () => {
    setPhoto(null);
    setRawImage(null);
    setIsScanning(false);
    setFaceValidation({ status: "IDLE", message: "", faceBox: null });
    setShowCropper(false);
    setBuilderId("");
    setBuilderTitle("");

    setForm({
      name: "",
      nickname: "",
      role: "",
      github: "",
      linkedin: "",
      twitter: "",
      group: "",
      members: "",
    });

    setFormat("card");
    setStep("upload");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =========================
     SOCIAL URL
  ========================= */

  const cleanSocialUrl = (value, type) => {
    if (!value.trim()) return "";

    let url = value.trim();

    if (url.startsWith("@")) {
      url = url.substring(1);
    }

    if (
      !url.startsWith("http://") &&
      !url.startsWith("https://")
    ) {
      if (type === "github")
        url = `https://github.com/${url}`;

      if (type === "linkedin")
        url = `https://www.linkedin.com/in/${url}`;

      if (type === "twitter")
        url = `https://x.com/${url}`;
    }

    return url;
  };

  /* =====================================================
     QR VERIFICATION PAGE
  ===================================================== */

  const urlParams = new URLSearchParams(
    window.location.search
  );

  const verifyId = urlParams.get("verify");

  if (verifyId) {
    const verifyName =
      urlParams.get("name") || "GOA BUILDER";

    const verifyRole =
      urlParams.get("role") || "BUILDER";

    const verifyGroup =
      urlParams.get("group") || "INDEPENDENT";

    return (
      <div className="verification-screen">

        <div className="verification-noise"></div>

        <div className="verification-container">

          {/* TOP BRAND */}

          <div className="verification-brand">

            <div className="verification-brand-mark">
              HH
            </div>

            <div>
              <div className="verification-brand-name">
                FRAME//GOA
              </div>

              <div className="verification-brand-sub">
                HACKER HOUSE · 2026
              </div>
            </div>

          </div>


          {/* CARD */}

          <div className="verification-card">

            {/* STATUS */}

            <div className="verification-status">

              <div className="verification-check">
                ✓
              </div>

              <div>
                <div className="verification-status-title">
                  VERIFIED BUILDER
                </div>

                <div className="verification-status-sub">
                  CREDENTIAL AUTHENTICATED
                </div>
              </div>

              <div className="verification-live">
                <span></span>
                LIVE
              </div>

            </div>


            {/* HERO */}

            <div className="verification-hero">

              <div className="verification-eyebrow">
                HACKER HOUSE GOA / CREDENTIAL
              </div>

              <h1>
                VERIFIED<span>.</span>
              </h1>

              <p>
                This Builder ID was generated through
                the official FRAME//GOA credential
                generator.
              </p>

            </div>


            {/* ID */}

            <div className="verification-id-box">

              <span>
                BUILDER ID
              </span>

              <strong>
                {verifyId}
              </strong>

              <small>
                UNIQUE CREDENTIAL IDENTIFIER
              </small>

            </div>


            {/* PROFILE */}

            <div className="verification-profile">

              <div className="verification-profile-row">

                <div>
                  <span>BUILDER</span>
                  <strong>{verifyName}</strong>
                </div>

                <div>
                  <span>ROLE / STACK</span>
                  <strong>{verifyRole}</strong>
                </div>

              </div>


              <div className="verification-profile-row">

                <div>
                  <span>GROUP</span>
                  <strong>{verifyGroup}</strong>
                </div>

                <div>
                  <span>EVENT</span>
                  <strong>HACKER HOUSE GOA</strong>
                </div>

              </div>

            </div>


            {/* VERIFIED FOOT */}

            <div className="verification-confirmation">

              <div className="verification-confirmation-icon">
                ✓
              </div>

              <div>
                <strong>
                  AUTHENTIC CREDENTIAL
                </strong>

                <p>
                  Credential ID matches the
                  FRAME//GOA verification record.
                </p>
              </div>

            </div>


            {/* TIMESTAMP */}

            <div className="verification-meta">

              <span>
                VERIFIED VIA QR
              </span>

              <span>
                FRAME//GOA / 2026
              </span>

            </div>

          </div>


          {/* CREATE */}

          <a
            href="/"
            className="verification-create"
          >
            CREATE YOUR OWN BUILDER CREDENTIAL
            <span>→</span>
          </a>


          <div className="verification-footer">

            <span>
              #FRAMEINGOA
            </span>

            <span>
              BUILDERS OF TOMORROW
            </span>

          </div>

        </div>

      </div>
    );
  }

  /* =====================================================
     MAIN APP
  ===================================================== */

  return (
    <div className="app">
      {/* NAVBAR */}

      <nav className="navbar">

        <div className="brand">

          <div className="brand-mark">
            HH
          </div>

          <div>
            <div className="brand-name">
              FRAME//GOA
            </div>

            <div className="brand-sub">
              HACKER HOUSE · 2026
            </div>
          </div>

        </div>

        <div className="nav-location">
          <span className="status-dot"></span>
          GOA / INDIA
        </div>

      </nav>


      {/* =================================================
          UPLOAD
      ================================================= */}

      {step === "upload" && (
        <main>

          <section className="hero">

            <div className="hero-content">

              <div className="eyebrow">
                <span className="eyebrow-line"></span>
                BUILDER CREDENTIAL GENERATOR
              </div>

              <h1>
                YOUR CODE.
                <br />
                <span>YOUR IDENTITY.</span>
                <br />
                YOUR GOA.
              </h1>

              <p className="hero-description">
                Turn your builder identity into a
                credential worth sharing.
                Create your Hacker House Goa 2026
                pass in seconds.
              </p>

              <div className="hero-tags">

                <div className="hero-tag">
                  ⚡ INSTANT
                </div>

                <div className="hero-tag">
                  NO LOGIN
                </div>

                <div className="hero-tag">
                  BUILT FOR X
                </div>

              </div>

            </div>


            <div className="generator-card">

              {/* FORMAT */}

              <div className="format-switcher">

                <button
                  type="button"
                  className={
                    format === "card"
                      ? "selected"
                      : ""
                  }
                  onClick={() =>
                    setFormat("card")
                  }
                >
                  <span>FORMAT B</span>
                  BUILDER ID
                </button>

                <button
                  type="button"
                  className={
                    format === "pfp"
                      ? "selected"
                      : ""
                  }
                  onClick={() =>
                    setFormat("pfp")
                  }
                >
                  <span>FORMAT A</span>
                  PFP FRAME
                </button>

              </div>


              <div className="card-header">

                <div>
                  <span className="step-number">
                    01
                  </span>

                  <span className="step-title">
                    YOUR PHOTO
                  </span>
                </div>

                <span className="required-text">
                  REQUIRED
                </span>

              </div>


              {isScanning ? (
                <div className="upload-zone scanning">
                  <div className="scanner-line"></div>
                  <div className="upload-icon spinner">⚡</div>
                  <h2>SCANNING FACE...</h2>
                  <p>Verifying human face in image</p>
                </div>
              ) : showCropper && rawImage ? (
                <ImageCropperModal
                  imageSrc={rawImage}
                  faceBox={faceValidation.faceBox}
                  onSave={(croppedUrl) => {
                    setPhoto(croppedUrl);
                    setShowCropper(false);
                  }}
                  onCancel={() => {
                    setPhoto(null);
                    setRawImage(null);
                    setShowCropper(false);
                    setFaceValidation({
                      status: "IDLE",
                      message: "",
                      faceBox: null,
                    });
                  }}
                />
              ) : !photo ? (
                <>
                  <label
                    className={`upload-zone ${dragging ? "dragging" : ""}`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                      onChange={(event) =>
                        handleFile(event.target.files[0])
                      }
                    />

                    <div className="upload-icon">↑</div>

                    <h2>DROP YOUR PHOTO</h2>

                    <p>
                      or <span>browse files</span>
                    </p>

                    <small>JPG · PNG · WEBP · HEIC</small>
                  </label>

                  {(faceValidation.status === "NO_FACE" ||
                    faceValidation.status === "MULTIPLE_FACES") && (
                    <div className="face-validation-error">
                      <span className="error-icon">⚠️</span>
                      <p>{faceValidation.message}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="uploaded-preview">
                  <img src={photo} alt="Uploaded builder" />

                  <button
                    type="button"
                    className="remove-photo"
                    onClick={() => {
                      setPhoto(null);
                      setRawImage(null);
                      setShowCropper(false);
                      setFaceValidation({
                        status: "IDLE",
                        message: "",
                        faceBox: null,
                      });
                    }}
                  >
                    ×
                  </button>

                  <div className="photo-ready">
                    ✓ PHOTO READY
                  </div>

                  <button
                    type="button"
                    className="adjust-crop-btn"
                    onClick={() => setShowCropper(true)}
                  >
                    ✂ ADJUST / CROP AGAIN
                  </button>
                </div>
              )}


              <div className="privacy-note">

                <span>◉</span>

                <span>
                  Your photo stays yours.
                  No account required.
                </span>

              </div>


              <button
                type="button"
                className={`build-button ${photo && faceValidation.status === "VALID"
                  ? "active"
                  : "disabled"
                  }`}
                disabled={!photo || faceValidation.status !== "VALID"}
                onClick={() => {
                  if (format === "card") {
                    setStep("form");
                  } else {
                    generateCredential();
                  }
                }}
              >

                <span>
                  {format === "card"
                    ? "CONTINUE TO BUILDER PROFILE"
                    : "BUILD MY PFP FRAME"}
                </span>

                <span>→</span>

              </button>

            </div>

          </section>


          <section className="feature-strip">

            <div className="feature-item">

              <span className="feature-number">
                01
              </span>

              <div>
                <strong>UPLOAD</strong>
                <p>Drop in your builder photo.</p>
              </div>

            </div>


            <div className="feature-divider"></div>


            <div className="feature-item">

              <span className="feature-number">
                02
              </span>

              <div>
                <strong>BUILD</strong>
                <p>Add your stack & identity.</p>
              </div>

            </div>


            <div className="feature-divider"></div>


            <div className="feature-item">

              <span className="feature-number">
                03
              </span>

              <div>
                <strong>SHARE</strong>
                <p>Download. Post. Build.</p>
              </div>

            </div>

          </section>


          <div className="marquee">
            <div className="marquee-track">

              <div className="marquee-content">
                HACKER HOUSE GOA
                <span>✦</span>
                BUILDERS OF TOMORROW
                <span>✦</span>
                FRAME//GOA
                <span>✦</span>
                #FRAMEINGOA
                <span>✦</span>
              </div>

              <div className="marquee-content" aria-hidden="true">
                HACKER HOUSE GOA
                <span>✦</span>
                BUILDERS OF TOMORROW
                <span>✦</span>
                FRAME//GOA
                <span>✦</span>
                #FRAMEINGOA
                <span>✦</span>
              </div>

            </div>
          </div>

        </main>
      )}


      {/* =================================================
          FORM
      ================================================= */}

      {step === "form" && (

        <main className="builder-page">

          <div className="builder-top">

            <button
              className="back-button"
              type="button"
              onClick={() =>
                setStep("upload")
              }
            >
              ← BACK
            </button>

            <div className="progress-label">
              <span>02</span>
              BUILDER PROFILE
            </div>

          </div>


          <section className="builder-layout">

            <div className="form-panel">

              <div className="form-heading">

                <div className="eyebrow">
                  <span className="eyebrow-line"></span>
                  BUILD YOUR IDENTITY
                </div>

                <h1>
                  MAKE IT
                  <br />
                  <span>YOURS.</span>
                </h1>

                <p>
                  A few details. One credential.
                  No signup, no friction.
                </p>

              </div>


              <div className="form-grid">

                <label className="field full">
                  <span>FULL NAME *</span>

                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      updateForm(
                        "name",
                        event.target.value
                      )
                    }
                    placeholder="Your name"
                    maxLength={32}
                  />
                </label>


                <label className="field">
                  <span>NICKNAME</span>

                  <input
                    type="text"
                    value={form.nickname}
                    onChange={(event) =>
                      updateForm(
                        "nickname",
                        event.target.value
                      )
                    }
                    placeholder="What do people call you?"
                    maxLength={20}
                  />
                </label>


                <label className="field">
                  <span>STACK / ROLE *</span>

                  <input
                    type="text"
                    value={form.role}
                    onChange={(event) =>
                      updateForm(
                        "role",
                        event.target.value
                      )
                    }
                    placeholder="AI Engineer / Designer..."
                    maxLength={30}
                  />
                </label>


                <label className="field">
                  <span>GITHUB</span>

                  <input
                    type="text"
                    value={form.github}
                    onChange={(event) =>
                      updateForm(
                        "github",
                        event.target.value
                      )
                    }
                    placeholder="username or profile URL"
                  />
                </label>


                <label className="field">
                  <span>LINKEDIN</span>

                  <input
                    type="text"
                    value={form.linkedin}
                    onChange={(event) =>
                      updateForm(
                        "linkedin",
                        event.target.value
                      )
                    }
                    placeholder="username or profile URL"
                  />
                </label>


                <label className="field">
                  <span>X / TWITTER</span>

                  <input
                    type="text"
                    value={form.twitter}
                    onChange={(event) =>
                      updateForm(
                        "twitter",
                        event.target.value
                      )
                    }
                    placeholder="@username"
                  />
                </label>


                <label className="field">
                  <span>GROUP NAME</span>

                  <input
                    type="text"
                    value={form.group}
                    onChange={(event) =>
                      updateForm(
                        "group",
                        event.target.value
                      )
                    }
                    placeholder="Your crew"
                    maxLength={28}
                  />
                </label>


                <label className="field full">
                  <span>GROUP MEMBERS</span>

                  <input
                    type="text"
                    value={form.members}
                    onChange={(event) =>
                      updateForm(
                        "members",
                        event.target.value
                      )
                    }
                    placeholder="Names separated by commas"
                  />
                </label>

              </div>


              <div className="form-actions">

                <button
                  className="build-button active"
                  type="button"
                  onClick={generateCredential}
                >
                  GENERATE MY CREDENTIAL
                  <span>→</span>
                </button>

              </div>

            </div>


            <div className="form-photo-panel">

              <div className="photo-panel-label">
                YOUR PHOTO
              </div>

              <div className="form-photo">

                <img
                  src={photo}
                  alt="Builder preview"
                />

                <div className="photo-overlay">
                  ✓ READY
                </div>

              </div>

              <div className="photo-panel-meta">

                <span>FORMAT</span>

                <strong>
                  BUILDER ID
                </strong>

              </div>

            </div>

          </section>

        </main>

      )}


      {/* =================================================
          RESULT
      ================================================= */}

      {step === "result" && (

        <main className="result-page">

          <div className="result-heading">

            <div>

              <div className="eyebrow">
                <span className="eyebrow-line"></span>
                CREDENTIAL GENERATED
              </div>

              <h1>
                YOU'RE
                <br />
                <span>IN.</span>
              </h1>

            </div>


            <button
              className="back-button"
              type="button"
              onClick={generateAnother}
            >
              ↻ NEW CREDENTIAL
            </button>

          </div>


          <section className="result-layout">

            <div className="pass-wrapper">

              {/* BUILDER CARD */}

              {format === "card" ? (

                <div
                  className="pass-card"
                  ref={passRef}
                >

                  <div className="pass-grid"></div>


                  <div className="pass-top">

                    <div>

                      <div className="pass-brand">
                        HH<span>//</span>GOA
                      </div>

                      <div className="pass-event">
                        HACKER HOUSE 2026
                      </div>

                    </div>


                    <div className="pass-status">
                      <span></span>
                      VERIFIED BUILDER
                    </div>

                  </div>


                  <div className="pass-main">

                    <div className="pass-photo">
                      <img
                        className="photo-main"
                        src={photo}
                        alt={form.name || "Builder"}
                      />

                      <div className="photo-corner tl"></div>
                      <div className="photo-corner tr"></div>
                      <div className="photo-corner bl"></div>
                      <div className="photo-corner br"></div>
                    </div>


                    <div className="pass-identity">

                      <div className="pass-title">
                        {builderTitle}
                      </div>

                      <h2>
                        {form.name}
                      </h2>

                      {form.nickname && (
                        <div className="nickname">
                          "{form.nickname}"
                        </div>
                      )}

                      <div className="pass-role">
                        {form.role}
                      </div>


                      <div className="pass-socials">

                        {form.github && (
                          <a
                            href={cleanSocialUrl(
                              form.github,
                              "github"
                            )}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GITHUB ↗
                          </a>
                        )}

                        {form.linkedin && (
                          <a
                            href={cleanSocialUrl(
                              form.linkedin,
                              "linkedin"
                            )}
                            target="_blank"
                            rel="noreferrer"
                          >
                            LINKEDIN ↗
                          </a>
                        )}

                        {form.twitter && (
                          <a
                            href={cleanSocialUrl(
                              form.twitter,
                              "twitter"
                            )}
                            target="_blank"
                            rel="noreferrer"
                          >
                            X ↗
                          </a>
                        )}

                      </div>

                    </div>

                  </div>


                  <div className="pass-bottom">

                    <div className="pass-meta">

                      <div>
                        <span>BUILDER ID</span>
                        <strong>{builderId}</strong>
                      </div>

                      <div>
                        <span>GROUP</span>

                        <strong>
                          {form.group ||
                            "INDEPENDENT"}
                        </strong>
                      </div>

                      <div>
                        <span>ORIGIN</span>
                        <strong>GOA / INDIA</strong>
                      </div>

                    </div>


                    <div className="pass-qr">

                      <QRCodeSVG
                        value={verificationUrl}
                        size={72}
                        bgColor="#f3f3ed"
                        fgColor="#090909"
                      />

                      <span>
                        SCAN / VERIFY
                      </span>

                    </div>

                  </div>


                  <div className="pass-footer">

                    <span>#FRAMEINGOA</span>

                    <span>
                      BUILDERS OF TOMORROW
                    </span>

                  </div>

                </div>

              ) : (

                /* PFP */

                <div
                  className="pfp-output"
                  ref={passRef}
                >

                  <div className="pfp-background">
                    <img src={photo} alt="" />
                  </div>

                  <div className="pfp-photo">
                    <img
                      src={photo}
                      alt={form.name || "Builder"}
                    />
                  </div>

                  <div className="pfp-frame">

                    <div className="pfp-top">

                      <div className="pfp-logo">
                        HH<span>//</span>GOA
                      </div>

                      <div className="pfp-year">
                        2026
                      </div>

                    </div>


                    <div className="pfp-corner pfp-tl"></div>
                    <div className="pfp-corner pfp-tr"></div>
                    <div className="pfp-corner pfp-bl"></div>
                    <div className="pfp-corner pfp-br"></div>


                    <div className="pfp-bottom">

                      <div>

                        <div className="pfp-title">
                          {builderTitle}
                        </div>

                        <div className="pfp-name">
                          {form.name || "BUILDER"}
                        </div>

                        {form.role && (
                          <div className="pfp-role">
                            {form.role}
                          </div>
                        )}

                      </div>


                      <div className="pfp-id">
                        {builderId}
                      </div>

                    </div>

                  </div>

                </div>

              )}

            </div>


            {/* ACTION PANEL */}

            <aside className="result-actions">

              <div className="result-card">

                <div className="result-card-label">
                  CREDENTIAL READY
                </div>

                <div className="result-id">
                  {builderId}
                </div>

                <p>
                  Your{" "}
                  {format === "card"
                    ? "Builder ID"
                    : "PFP Frame"}{" "}
                  is ready as a shareable image.
                </p>


                <button
                  className="action-primary"
                  type="button"
                  onClick={downloadPass}
                >
                  ↓ DOWNLOAD{" "}
                  {format === "card"
                    ? "PASS"
                    : "PFP"}
                </button>


                <button
                  className="action-secondary"
                  type="button"
                  onClick={shareToX}
                >
                  𝕏 SHARE TO X
                </button>


                <button
                  className="action-secondary"
                  type="button"
                  onClick={nativeShare}
                >
                  ↗ SHARE CREDENTIAL
                </button>

              </div>


              {/* QR CARD */}

              <div className="verification-mini">

                <div className="verification-mini-icon">
                  ✓
                </div>

                <div>

                  <strong>
                    QR VERIFICATION
                  </strong>

                  <p>
                    Scan the QR to authenticate
                    this Builder ID.
                  </p>

                </div>

              </div>


              {/* SOCIAL LINKS */}

              {(form.github ||
                form.linkedin ||
                form.twitter) && (

                  <div className="social-links-card">

                    <div>
                      YOUR LINKS
                    </div>


                    {form.github && (
                      <a
                        href={cleanSocialUrl(
                          form.github,
                          "github"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>GitHub</span>
                        ↗
                      </a>
                    )}


                    {form.linkedin && (
                      <a
                        href={cleanSocialUrl(
                          form.linkedin,
                          "linkedin"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>LinkedIn</span>
                        ↗
                      </a>
                    )}


                    {form.twitter && (
                      <a
                        href={cleanSocialUrl(
                          form.twitter,
                          "twitter"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>X / Twitter</span>
                        ↗
                      </a>
                    )}

                  </div>

                )}


              <button
                className="another-button"
                type="button"
                onClick={generateAnother}
              >
                GENERATE ANOTHER PASS
                <span>→</span>
              </button>

            </aside>

          </section>

        </main>

      )}


      {/* FOOTER */}

      <footer className="site-footer">

        <div className="footer-main">

          {/* BRAND */}
          <div className="footer-brand-block">
            <div className="footer-brand-mark">
              HH
            </div>

            <div>
              <div className="footer-brand-name">
                FRAME//GOA
              </div>

              <div className="footer-brand-sub">
                BUILDER CREDENTIAL GENERATOR
              </div>
            </div>
          </div>


          {/* TEAM */}
          <div className="footer-team-block horizon-team">
            <div className="footer-label-highlight">⚡ BUILT BY</div>
            <div className="footer-team-heading">HORIZON</div>

            <div className="footer-members-grid">
              <div className="member-badge">
                <span className="member-icon">👑</span>
                <span className="member-name">PRINCE SAHU</span>
              </div>
              <div className="member-badge">
                <span className="member-icon">🚀</span>
                <span className="member-name">ANIKET RAJ</span>
              </div>
              <div className="member-badge">
                <span className="member-icon">⚡</span>
                <span className="member-name">UTKARSH TIWARI</span>
              </div>
            </div>
          </div>


          {/* EVENT */}
          <div className="footer-event-block">

            <div className="footer-label">
              EVENT / LOCATION
            </div>

            <div className="footer-event-name">
              HACKER HOUSE GOA
            </div>

            <div className="footer-event-year">
              GOA / INDIA · 2026
            </div>

            <div className="footer-tech-panel">

              <div className="footer-tech-row">
                <span>BUILD VECTOR</span>
                <strong>071°</strong>
              </div>

              <div className="footer-tech-row">
                <span>SIGNAL</span>
                <strong className="signal-active">
                  <i></i>
                  ACTIVE
                </strong>
              </div>

              <div className="footer-tech-row">
                <span>MODE</span>
                <strong>BUILDER</strong>
              </div>

            </div>

          </div>

        </div>


        {/* BOTTOM LINE */}
        <div className="footer-bottom">

          <div className="footer-status">
            <span className="footer-status-dot"></span>
            DESIGNED · BUILT · SHIPPED
          </div>

          <div className="footer-hashtag">
            #FRAMEINGOA
          </div>

          <div className="footer-copyright">
            © 2026 HORIZON
          </div>

        </div>

      </footer>

    </div>
  );
}

export default App;