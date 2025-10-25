import React, { useRef, useEffect, useState } from 'react';
import { styles } from '../styles/componentStyles';

// jsQR is loaded from a script tag in index.html
declare const jsQR: any;

interface UniversalScannerProps {
    onScanSuccess: (data: string) => void;
    onCancel: () => void;
}

export const UniversalScanner = ({ onScanSuccess, onCancel }: UniversalScannerProps) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [scanMessage, setScanMessage] = useState('Align QR code with the camera.');

    useEffect(() => {
        let animationFrameId: number;

        const startScan = async () => {
             if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
                setScanMessage('Camera access not supported by this browser.');
                return;
            }

            const idealConstraints = { video: { facingMode: 'environment' } };
            const fallbackConstraints = { video: true };

            let stream;
            try {
                // First, try for the back camera (ideal for mobile)
                stream = await navigator.mediaDevices.getUserMedia(idealConstraints);
            } catch (err: any) {
                console.warn("Could not get environment camera, trying fallback:", err.name, err.message);
                // If that fails, try for any available camera (e.g., webcam)
                try {
                    stream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
                } catch (fallbackErr: any) {
                    console.error("Camera access error on both attempts:", fallbackErr.name, fallbackErr.message);
                    let message = 'Could not access the camera.';
                    // Provide specific feedback based on the error type
                    switch (fallbackErr.name) {
                        case 'NotFoundError':
                        case 'DevicesNotFoundError': // Some browsers use this alias
                            message = 'No camera found on this device.';
                            break;
                        case 'NotAllowedError':
                        case 'PermissionDeniedError': // Some browsers use this alias
                            message = 'Camera permission denied. Please enable it in your browser settings and refresh the page.';
                            break;
                        case 'NotReadableError':
                            message = 'The camera is currently in use by another application.';
                            break;
                        default:
                            message = `An unexpected camera error occurred: ${fallbackErr.name}`;
                            break;
                    }
                    setScanMessage(message);
                    return; // Stop execution if no camera is found/allowed
                }
            }
            
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                try {
                    await videoRef.current.play();
                    animationFrameId = requestAnimationFrame(tick);
                } catch (playErr) {
                    console.error("Error playing video stream:", playErr);
                    setScanMessage('Could not start the camera stream.');
                }
            }
        };

        const tick = () => {
            if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                if (canvasRef.current) {
                    const canvas = canvasRef.current.getContext('2d');
                    if (canvas) {
                        canvasRef.current.height = videoRef.current.videoHeight;
                        canvasRef.current.width = videoRef.current.videoWidth;
                        canvas.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
                        const imageData = canvas.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
                        const code = jsQR(imageData.data, imageData.width, imageData.height, {
                            inversionAttempts: 'dontInvert',
                        });

                        if (code) {
                            onScanSuccess(code.data);
                            return; // Stop scanning
                        }
                    }
                }
            }
            animationFrameId = requestAnimationFrame(tick);
        };

        startScan();

        return () => {
            // Cleanup: stop the camera stream and cancel animation frame
            cancelAnimationFrame(animationFrameId);
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [onScanSuccess]);

    return (
        <div style={styles.modalBackdrop} onClick={onCancel}>
            <div style={styles.scannerView} onClick={e => e.stopPropagation()}>
                <video ref={videoRef} style={styles.scannerVideo} muted playsInline />
                <canvas ref={canvasRef} style={{ display: 'none' }} />
                <div style={styles.scannerMessage}>{scanMessage}</div>
                <button style={{ ...styles.closeButton, position: 'absolute', top: '10px', right: '10px', color: 'white', backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: '50%' }} onClick={onCancel}>×</button>
            </div>
        </div>
    );
};