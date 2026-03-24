import os
import pytesseract
from PIL import Image
import cv2
import numpy as np
import io

# Explicitly set Tesseract path for Windows
TESSERACT_PATH = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
if os.path.exists(TESSERACT_PATH):
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH

class OCRService:
    def __init__(self, tesseract_path: str = None):
        if tesseract_path:
            pytesseract.pytesseract.tesseract_cmd = tesseract_path

    async def extract_text(self, file_bytes: bytes, filename: str = "") -> str:
        # Convert bytes to image
        try:
            image = Image.open(io.BytesIO(file_bytes))
            
            # Preprocessing using OpenCV
            open_cv_image = np.array(image)
            # Convert RGB to BGR 
            if len(open_cv_image.shape) == 3:
                open_cv_image = cv2.cvtColor(open_cv_image, cv2.COLOR_RGB2BGR)
            
            # 1. Grayscale
            gray = cv2.cvtColor(open_cv_image, cv2.COLOR_BGR2GRAY)
            
            # 2. Denoising (Bilateral filtering preserves edges while removing noise)
            denoised = cv2.bilateralFilter(gray, 9, 75, 75)
            
            # 3. Adaptive Thresholding (Better than Otsu for varying lighting)
            thresh = cv2.adaptiveThreshold(
                denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                cv2.THRESH_BINARY, 11, 2
            )
            
            # 4. Extract text. ID cards often work best with grayscale rather than harsh thresholding
            # because Tesseract has its own internal binarization (Leptonica) that handles backgrounds well.
            text_gray = pytesseract.image_to_string(gray, config='--oem 3 --psm 3')
            
            # If it failed to get decent text from gray, try thresholded
            if len(text_gray.split()) < 5:
                text_gray = pytesseract.image_to_string(thresh, config='--oem 3 --psm 6')
            
            return text_gray.strip()
        except Exception as e:
            print(f"OCR Error: {e}. Falling back to filename placeholder.")
            # Fallback for prototype: return descriptive mock text based on filename
            filename_lower = filename.lower()
            if "aadhar" in filename_lower or "aadhaar" in filename_lower:
                return "GOVERNMENT OF INDIA Aadhaar Card - Mock Extracted Text for Demo"
            elif "invoice" in filename_lower:
                return "INVOICE #12345 TOTAL: $500.00 - Mock Extracted Text for Demo"
            elif "contract" in filename_lower:
                return "SERVICE AGREEMENT CONTRACT - Mock Extracted Text for Demo"
            
            return f"Mock text for document: {filename}. OCR failed: {str(e)}"
