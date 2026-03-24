# 🚀 DocFlow Pro: AI Document Automation System

**DocFlow Pro** is an AI-powered, full-stack enterprise automation system designed to eliminate manual data entry. It acts as an overarching pipeline that ingests unstructured image documents (like ID cards, invoices, or forms), accurately reads the text using robust OCR, intelligently classifies what type of document it is, and then strictly extracts vital entities (like Names and ID Numbers) into a structured format. 

It also includes a premium, glassmorphism-inspired dashboard that tracks system analytics and allows a "Human-in-the-Loop" workflow to manually verify or edit the AI's conclusions before committing them to a secure database.

---

## 🔄 Core Workflow (How it Works)

The system operates on an automated ingestion-to-approval pipeline:

1. **Ingestion (Upload):** The user securely uploads an image of a document via the React frontend.
2. **Pre-Processing & OCR:** The image is sent to the FastAPI backend, where OpenCV processes the image (applying grayscale and adaptive thresholding rules based on the image's complexity). **Tesseract OCR** then fires off, utilizing dynamic Page Segmentation Modes (PSM 3 and 6) to read text evenly across colorful backgrounds.
3. **Machine Learning Classification:** The raw OCR text is piped into an NLP Model (relying on `scikit-learn` using TF-IDF vectorization and a custom-trained classifier) to determine if the document is a PAN Card, Aadhaar Card, Voter ID, Driving License, or Invoice.
4. **Entity Extraction Heuristics:** Based on the classification, deep regex protocols and cascading heuristics fire up. For example, if it's an Aadhaar Card, it uses positional logic to hunt down the Card Holder's Name and 12-digit number. If it skips or misreads characters, fuzzy-matching fallbacks rescue the extraction.
5. **Human-in-the-Loop Review:** The data is piped instantly back to the beautiful React Split-View UI. The user views the raw image on the left and the newly structured data on the right.
6. **Editing & Approval:** If the AI missed or garbled a character, the user can instantly convert the data fields into manual text inputs to fix them. Once verified, the user clicks "Commit Intelligence," permanently securing the structured data to the SQLite SQL database.

---

## 💡 Key Features Highlight

* **Zero-Touch Document Tagging:** Automatically classifies unstructured text documents into rigid categories without the user pressing a button.
* **Smart Entity Parsing:** Pulls specific contextual data (Name, Document ID) entirely based on the geometry and context of the OCR text line.
* **Premium UI/UX:** Built with a hyper-modern aesthetic—featuring Framer Motion micro-animations, glassmorphic blurred headers, dynamic layout routing, and real-time interactive analytics grids.
* **Interactive Split-View Extractor:** Allows side-by-side validation of the original document image against the neural-inferred text and extracted metadata.
* **"Fuzzy" OCR Resilience:** Built-in backend safeguards to ensure that if the OCR reads an `8` instead of a `B`, the data is still salvaged and properly formatted.
* **Bulk Management Framework:** Features to select, aggressively purge, or bulk-approve large volumes of documents from the main search registry.

---

## 🛠️ Technology Stack Architecture

### **Frontend Client**
* **React 18 & Vite**
* **Tailwind CSS**
* **Framer Motion**
* **Lucide React**
* **Axios**

### **Backend Engine**
* **FastAPI:** A high-performance, asynchronous Python web framework managing the API endpoints securely and quickly.
* **PyTesseract & Tesseract OCR:** The open-source powerhouse used to mathematically convert pixel data into readable, raw string characters.
* **OpenCV (`cv2`):** Used strictly for image pre-processing (Grayscale conversion, noise reduction, and adaptive thresholding).
* **Scikit-Learn (`sklearn`):** Utilizing a Machine Learning pipeline (TF-IDF Vectorizer coupled with a Naive Bayes/Random Forest model).
* **Python Regex (`re`):** Crafting specific string validation heuristics to find IDs.

### **Database & Data Modeling**
* **SQLite:** Lightweight relational DB.
* **SQLAlchemy:** Python Object Relational Mapper (ORM).
* **Pydantic:** Strictly defining data shapes and enforcing type-safety.

---

## ⚙️ Running Locally

### Backend
1. cd `backend`
2. Run `uvicorn main:app --reload`
3. API runs on `http://localhost:8000`

### Frontend
1. cd `frontend`
2. Run `npm install` and then `npm run dev`
3. UI runs on `http://localhost:5173`
