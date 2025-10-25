import React from 'react';
import { ProjectDocument } from '../types';
import { styles } from '../styles/componentStyles';

interface DocumentViewerProps {
    document: ProjectDocument | null;
    onClose: () => void;
}

const getFileType = (url: string): string => {
    const extension = url.split('.').pop()?.toLowerCase() || url.split('?')[0].split('.').pop()?.toLowerCase();
    switch (extension) {
        case 'pdf': return 'pdf';
        case 'doc':
        case 'docx': return 'word';
        case 'xls':
        case 'xlsx': return 'excel';
        case 'jpg':
        case 'jpeg':
        case 'png':
        case 'gif':
        case 'bmp':
        case 'webp': return 'image';
        case 'txt':
        case 'csv':
        case 'md':
        case 'json':
        case 'xml':
        case 'html':
        case 'htm': return 'text';
        default: return 'unknown';
    }
};

const renderDocument = (document: ProjectDocument) => {
    const fileType = getFileType(document.name);

    switch (fileType) {
        case 'pdf':
            return (
                <object
                    data={document.url}
                    type="application/pdf"
                    style={styles.documentViewerIframe}
                    title={document.name}
                >
                    <div style={styles.documentViewerError}>
                        <p>Unable to display PDF directly in browser.</p>
                        <p>File: {document.name}</p>
                        <a
                            href={document.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={styles.documentViewerDownloadLink}
                        >
                            Open/Download PDF
                        </a>
                    </div>
                </object>
            );
        case 'word':
        case 'excel':
            // Use Google Docs Viewer for Office documents
            const googleViewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(document.url)}&embedded=true`;
            return (
                <iframe
                    src={googleViewerUrl}
                    style={styles.documentViewerIframe}
                    title={document.name}
                />
            );
        case 'image':
            return (
                <div style={styles.documentViewerImageContainer}>
                    <img
                        src={document.url}
                        alt={document.name}
                        style={styles.documentViewerImage}
                    />
                </div>
            );
        case 'text':
            return (
                <div style={styles.documentViewerTextContainer}>
                    <p style={{ marginBottom: '1rem', color: '#6c757d' }}>
                        Text file preview. For full content, download the file.
                    </p>
                    <a
                        href={document.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.documentViewerDownloadLink}
                    >
                        Download File
                    </a>
                </div>
            );
        default:
            return (
                <div style={styles.documentViewerError}>
                    <p>Unsupported file type</p>
                    <p>File: {document.name}</p>
                    <a
                        href={document.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.documentViewerDownloadLink}
                    >
                        Download File
                    </a>
                </div>
            );
    }
};

export const DocumentViewer: React.FC<DocumentViewerProps> = ({ document, onClose }) => {
    if (!document) return null;

    return (
        <div style={styles.documentViewerOverlay} onClick={onClose}>
            <div style={styles.documentViewerContainer} onClick={e => e.stopPropagation()}>
                <div style={styles.documentViewerHeader}>
                    <h3 style={styles.documentViewerTitle}>{document.name}</h3>
                    <button
                        style={styles.documentViewerCloseButton}
                        onClick={onClose}
                        aria-label="Close document viewer"
                    >
                        ×
                    </button>
                </div>
                <div style={styles.documentViewerContent}>
                    {renderDocument(document)}
                </div>
            </div>
        </div>
    );
};
