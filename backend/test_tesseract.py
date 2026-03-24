import pytesseract
import os
from PIL import Image
import io

# Explicitly set path for diagnostic
path = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
pytesseract.pytesseract.tesseract_cmd = path

print(f"Attempting to use Tesseract at: {path}")
print(f"File exists: {os.path.exists(path)}")

try:
    # Create a simple image with text if possible, or just check version
    version = pytesseract.get_tesseract_version()
    print(f"Tesseract Version: {version}")
    
    # Try to process a dummy image (just 1x1 black pixel is fine to test call)
    img = Image.new('RGB', (100, 30), color = (255, 255, 255))
    text = pytesseract.image_to_string(img)
    print("OCR Call successful (empty image test)")
except Exception as e:
    print(f"ERROR: {str(e)}")
