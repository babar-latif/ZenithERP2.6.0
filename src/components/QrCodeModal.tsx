import React from 'react';
import { QrCodeData } from '../types';
import { styles } from '../styles/componentStyles';

interface QrCodeModalProps {
    data: QrCodeData;
    onClose: () => void;
}

export const QrCodeModal = ({ data, onClose }: QrCodeModalProps) => {
    const qrDataString = JSON.stringify(data);
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(qrDataString)}&size=250x250&qzone=1`;

    const handlePrint = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head><title>Print QR Code</title></head>
                    <body style="text-align: center; margin-top: 50px;">
                        <h2>${data.name}</h2>
                        <img src="${qrImageUrl}" alt="QR Code" />
                        <script>window.onload = function() { window.print(); window.close(); }</script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.href = qrImageUrl;
        link.download = `${data.type}_${data.id}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div style={styles.modalBackdrop} onClick={onClose}>
            <div style={styles.qrCodeModal} onClick={(e) => e.stopPropagation()}>
                <h3 style={styles.confirmationModalTitle}>{data.name}</h3>
                <img 
                    src={qrImageUrl}
                    alt="Generated QR Code" 
                    style={styles.qrCodeImage}
                />
                <div style={{...styles.confirmationModalActions, marginTop: '2rem'}}>
                    <button onClick={handlePrint} style={{...styles.settingsPageButton, ...styles.settingsButtonOutline}}>Print</button>
                    <button onClick={handleDownload} style={{...styles.settingsPageButton, ...styles.settingsButtonPrimary}}>Download</button>
                </div>
            </div>
        </div>
    );
};
