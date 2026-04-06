# 🚀 DocFlow Pro: Project Walkthrough & Architecture

This document provides a detailed technical overview of the **DocFlow Pro - AI Document Automation System**.

## 🌟 Overview
DocFlow Pro is an AI-powered enterprise solution designed to automate the extraction and classification of unstructured image documents (ID cards, forms, invoices). 

It utilizes a "Human-in-the-Loop" workflow, allowing manual verification of AI-extracted data before committing it to a secure database.

---

## 🏗️ Technical Stack

### **Backend (The Intelligence Engine)**
*   **FastAPI:** High-performance, asynchronous Python web framework.
*   **Tesseract OCR:** Core optical character recognition engine.
*   **OpenCV:** Image pre-processing for noise reduction and thresholding.
*   **Scikit-Learn:** NLP model for document classification (TF-IDF + Naive Bayes).
*   **SQLAlchemy & SQLite:** Structured data modeling and persistence.

### **Frontend (The User Experience)**
*   **React 18 & Vite:** Modern reactive framework with ultra-fast builds.
*   **Tailwind CSS:** Utility-first styling for a sleek, custom UI.
*   **Framer Motion:** Smooth micro-animations and page transitions.
*   **Lucide React:** Modern, consistent iconography.

---

## 🔄 Core Workflow Pipeline

### 1. Ingestion & Pre-processing
When an image is uploaded, it undergoes several OpenCV transformations:
*   **Grayscale conversion** for better contrast.
*   **Adaptive thresholding** to handle uneven lighting in photos.
*   **Noise reduction** to clarify characters for OCR.

### 2. OCR & Text Extraction
Tesseract scans the pre-processed image using dynamic Page Segmentation Modes (PSM) to handle different document layouts (columns vs. single line text).

### 3. Machine Learning Classification
The raw text is vectorized using TF-IDF and passed to a trained classifier. The system automatically identifies the type:
*   **Aadhaar Card**
*   **PAN Card**
*   **Voter ID**
*   **Driving License**
*   **Invoice**

### 4. Entity Parsing (RegEx & Heuristics)
Based on the classification, the system applies specific "hunting" logic:
*   **PAN:** Looks for the 10-digit alphanumeric pattern `[A-Z]{5}[0-9]{4}[A-Z]{1}`.
*   **Aadhaar:** Looks for the 12-digit spaced number pattern.
*   **Name Detection:** Uses positional geometry (e.g., text found below the "DOB" marker).

### 5. Human-in-the-Loop Review
The UI provides a **Split-View Dashboard**:
*   **Left Side:** Raw document image.
*   **Right Side:** AI-extracted fields (Name, ID, Date, etc.).
*   The user can manually edit any field if the OCR misread a character.

### 6. Commitment
Once verified, the structured data is pushed to the SQLite database via a `POST` request.

---

## 🛠️ Developer Setup

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

> [!IMPORTANT]
> **Tesseract Installation:** Ensure `tesseract` is in your system's PATH variable for the backend to function correctly.
