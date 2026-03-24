import re

text = """GOVT OF INDIA

caret War ton ws
Permanent Account Number Card

® cour TAX DEPARTMENT 1" ¢

q a, . MMR
; a
BQRUGULA SURESH — ae

fiat ierarq /Father'sName
BORUGULA MUNASWAMY

in case this card is lost / found, kindly inform / return to +.
Jecome Tax PAN Services ‘Bait, UTUTSE "
(No: 3, Sector 11, CBD Belapur,
dumbai - 400 614,

Fear ot ord oe pra afta wt attere :
area 2 an afte, UTITSL"""

filename = "pan.jpeg"

def classify(text, filename):
    text_lower = text.lower()
    filename_lower = filename.lower()
    # Remove whitespace for keyword matching subset
    text_compact = "".join(text_lower.split())
    
    print(f"Text length: {len(text)}")
    print(f"Compact text preview: {text_compact[:100]}")
    
    pan_regex = r"[A-Z]{5}[0-9]{4}[A-Z]{1}"
    pan_keywords = ["permanentaccountnumber", "incometax", "pancard", "taxdepartment"]
    
    matches_kw = any(kw in text_compact for kw in pan_keywords)
    matches_regex = re.search(pan_regex, text.upper())
    matches_filename = "pan" in filename_lower
    
    print(f"Matches Keywords: {matches_kw}")
    print(f"Matches Regex: {matches_regex}")
    print(f"Matches Filename: {matches_filename}")
    
    if matches_kw or matches_regex or matches_filename:
        return "PAN Card"
        
    return "Other"

print(f"Result: {classify(text, filename)}")
