"use client";

/* eslint-disable @next/next/no-img-element -- the photo just taken */
import { useEffect, useRef, useState } from "react";
import { PixelButton } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { captureCardFromVideo, cardFromFile } from "@/lib/scan/browser";
import { cardFrame } from "@/lib/scan/regions";
import styles from "./scanner.module.css";

type CameraState = "starting" | "live" | "denied" | "unavailable";

/** Back camera with a card-shaped frame; gallery upload as fallback (Spec 2.2). */
export function CameraView({
  onCapture,
  busy,
  photo,
  photoText,
  onNext,
}: {
  onCapture: (card: HTMLCanvasElement) => void;
  busy?: boolean;
  /** Photo being worked on: it stays on screen instead of the moving camera image */
  photo?: string | null;
  photoText?: string;
  /** Back to the live camera */
  onNext?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [state, setState] = useState<CameraState>("starting");
  const [torch, setTorch] = useState<boolean | null>(null);
  const [uploadError, setUploadError] = useState(false);
  const [frame, setFrame] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState("unavailable");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            // the collector number is tiny: take what the camera can deliver
            width: { ideal: 2560 },
            height: { ideal: 1440 },
          },
          audio: false,
        });
        if (cancelled) {
          // left the page while the permission dialog was open: do not keep the camera running
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current!;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        const track = stream.getVideoTracks()[0];
        trackRef.current = track;
        const caps = (track.getCapabilities?.() ?? {}) as MediaTrackCapabilities & {
          torch?: boolean;
        };
        setTorch(caps.torch ? false : null);
        setState("live");
      } catch (e) {
        if (cancelled) return;
        setState(
          e instanceof DOMException && e.name === "NotAllowedError" ? "denied" : "unavailable",
        );
      }
    }
    void start();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Overlay rectangle in CSS pixels, matching the crop of captureCardFromVideo (object-fit: contain)
  useEffect(() => {
    const video = videoRef.current;
    if (!video || state !== "live") return;
    const update = () => {
      const { clientWidth: cw, clientHeight: ch, videoWidth: vw, videoHeight: vh } = video;
      if (!vw || !vh) return;
      const scale = Math.min(cw / vw, ch / vh);
      const f = cardFrame(vw, vh);
      const ox = (cw - vw * scale) / 2;
      const oy = (ch - vh * scale) / 2;
      setFrame({ x: ox + f.x * scale, y: oy + f.y * scale, w: f.w * scale, h: f.h * scale });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(video);
    video.addEventListener("loadedmetadata", update);
    return () => {
      ro.disconnect();
      video.removeEventListener("loadedmetadata", update);
    };
  }, [state]);

  // Space triggers the shutter when no control has focus (keyboard use)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== " " || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t && t.closest("input, select, textarea, button, a, dialog, [role=button]")) return;
      e.preventDefault();
      if (busy) return;
      if (photo) return onNext?.();
      const video = videoRef.current;
      if (video && state === "live") onCapture(captureCardFromVideo(video));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state, busy, photo, onNext, onCapture]);

  async function toggleTorch() {
    const track = trackRef.current;
    if (!track || torch === null) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setTorch(null); // reported but not usable: hide the button
    }
  }

  function capture() {
    const video = videoRef.current;
    if (video && state === "live" && !busy) onCapture(captureCardFromVideo(video));
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const card = await cardFromFile(file);
      setUploadError(false);
      onCapture(card);
    } catch {
      setUploadError(true);
    }
  }

  return (
    <div className={styles.camera}>
      <div className={styles.viewfinder}>
        <video ref={videoRef} className={styles.video} playsInline muted aria-label="Kamerabild" />
        {frame && !photo && (
          <div
            className={styles.frame}
            style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }}
            aria-hidden="true"
          />
        )}
        {photo && (
          <div className={styles.photo}>
            <img src={photo} alt="Aufgenommenes Foto" />
            {photoText && <p className={styles.photoText}>{photoText}</p>}
          </div>
        )}
        {state !== "live" && !photo && (
          <div className={styles.cameraMessage}>
            {state === "starting" && <Notice>Kamera wird gestartet …</Notice>}
            {state === "denied" && (
              <Notice tone="error">
                Kein Zugriff auf die Kamera. Erlaube ihn in den Browser-Einstellungen oder lade ein
                Foto hoch.
              </Notice>
            )}
            {state === "unavailable" && (
              <Notice tone="error">Keine Kamera gefunden. Lade stattdessen ein Foto hoch.</Notice>
            )}
          </div>
        )}
      </div>
      {uploadError && (
        <Notice tone="error">
          Dieses Foto kann der Browser nicht öffnen. Nimm ein JPG oder PNG.
        </Notice>
      )}
      <div className={styles.cameraControls}>
        <label className={styles.uploadButton}>
          Foto
          <input
            type="file"
            accept="image/*"
            onChange={upload}
            disabled={busy}
            className="visually-hidden"
          />
        </label>
        {photo ? (
          <PixelButton variant="primary" onClick={onNext} disabled={busy}>
            {busy ? "Moment …" : "Neues Foto"}
          </PixelButton>
        ) : (
          <button
            type="button"
            className={styles.shutter}
            onClick={capture}
            disabled={state !== "live" || busy}
            aria-label="Karte scannen"
          />
        )}
        {torch !== null ? (
          <PixelButton
            variant={torch ? "primary" : "neutral"}
            onClick={toggleTorch}
            aria-pressed={torch}
          >
            Licht
          </PixelButton>
        ) : (
          <span className={styles.spacer} />
        )}
      </div>
    </div>
  );
}
