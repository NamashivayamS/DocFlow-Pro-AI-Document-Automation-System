from app.services.extractor_service import ExtractorService

text = """GOVT OF INDIA
Permanent Account Number Card
INCOME TAX DEPARTMENT
BORUGULA SURESH
Father'sName
BORUGULA MUNASWAMY
CYMPB5839A
"""

result = ExtractorService.extract_entities(text, "PAN Card")
print("PAN Extraction:", result)

text_aadhaar = """GOVT OF INDIA
Aadhaar Card
BORUGULA SURESH
DOB
06/03/1992
1234 5678 9012
"""

result_aadhaar = ExtractorService.extract_entities(text_aadhaar, "Aadhaar Card")
print("Aadhaar Extraction:", result_aadhaar)
