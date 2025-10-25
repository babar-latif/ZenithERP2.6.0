# Document Viewer Implementation

## Current Status
- [x] Analyzed existing document structure (ProjectDocument with id, name, url)
- [x] Identified where documents are displayed (AddProjectForm.tsx)
- [x] Planned implementation approach

## Pending Tasks
- [x] Create DocumentViewer component with file type support
- [x] Add right sidebar state to AppLayout
- [x] Modify AddProjectForm to make documents clickable
- [x] Add styles for sidebar and document viewer
- [ ] Test with different file types
- [ ] Handle edge cases (unsupported files, loading states, errors)

## Implementation Details
- DocumentViewer: Support PDFs (iframe), images (img), docs/xlsx (iframe with Google Docs viewer)
- Right sidebar: 400px width, overlay on mobile
- Click handlers: Pass document data to sidebar state
- File type detection: Based on URL extension or MIME type
