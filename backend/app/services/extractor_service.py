import re

class ExtractorService:
    @staticmethod
    def extract_entities(text: str, category: str) -> dict:
        """
        Extracts Name and ID based on document category using Regex/Heuristics
        """
        result = {"name": None, "id_number": None}
        text_upper = text.upper()
        
        # Helper to find a name-like string (Capitalized words, ignoring short words)
        def find_name_heuristic(text_lines):
            for line in text_lines:
                line = line.strip()
                if not line or len(line) < 4:
                    continue
                # If a line has words and no numbers, it might be a name
                if re.match(r'^[A-Z][A-Za-z\s]+$', line) and not any(char.isdigit() for char in line):
                    # Skip common headers
                    if not any(skip in line.upper() for skip in ["GOVT", "INDIA", "DEPARTMENT", "ELECTION", "COMMISSION", "INCOME TAX", "FATHER"]):
                        return line
            return None

        lines = [line.strip() for line in text.split('\n') if line.strip()]

        if category == "PAN Card":
            # Extract PAN Number (generous regex without strict word boundaries)
            pan_match = re.search(r'([A-Z]{5}[0-9]{4}[A-Z]{1})', text_upper)
            if pan_match:
                result["id_number"] = pan_match.group(1)
            else:
                # Fallback: Find a 10-character alphanumeric string that has mixed letters/digits
                for word in text_upper.split():
                    word_clean = re.sub(r'[^A-Z0-9]', '', word)
                    if len(word_clean) == 10:
                        if sum(c.isalpha() for c in word_clean) >= 3 and sum(c.isdigit() for c in word_clean) >= 2:
                            result["id_number"] = word_clean
                            break
            
            # Heuristic for Name on PAN: Usually below "Name" or "INCOME TAX DEPARTMENT"
            name_candidates = []
            for i, line in enumerate(lines):
                if "NAME" in line.upper() and "FATHER" not in line.upper() and i + 1 < len(lines):
                    name_cand = lines[i+1]
                    if not any(char.isdigit() for char in name_cand):
                        result["name"] = name_cand
                        break
                
                # Collect fully uppercase lines that might be the name
                if len(line) > 5 and re.match(r'^[A-Z\s\.]+$', line) and not any(char.isdigit() for char in line):
                    if not any(header in line for header in ["GOVT", "INDIA", "INCOME TAX", "DEPARTMENT", "FATHER", "PERMANENT", "ACCOUNT", "NUMBER", "CARD", "SIGNATURE"]):
                        name_candidates.append(line)
            
            if not result["name"] and name_candidates:
                # The first valid uppercase candidate is usually the name
                result["name"] = name_candidates[0]

        elif category == "Aadhaar Card":
            # Extract Aadhaar Number (12 digits, often formatted as 4 4 4)
            aadhaar_match = re.search(r'\b(\d{4}\s\d{4}\s\d{4})\b', text)
            if aadhaar_match:
                result["id_number"] = aadhaar_match.group(1)
            
            # Name heuristic for Aadhaar (often followed by DOB line)
            for i, line in enumerate(lines):
                if "DOB" in line.upper() or "YEAR OF BIRTH" in line.upper():
                    # Scan backwards for a line that isn't just symbols/numbers
                    for j in range(i-1, max(-1, i-4), -1):
                        name_cand = lines[j].strip()
                        # Require at least 4 characters and some alphabets
                        if len(name_cand) > 3 and any(c.isalpha() for c in name_cand) and not re.match(r'^[\W\d_]+$', name_cand):
                            # Ensure it doesn't look like noisy data "3 :"
                            if ":" not in name_cand or len(name_cand) > 5:
                                clean_name = re.sub(r'^[^A-Z]+', '', name_cand).rstrip(' :;')
                                result["name"] = clean_name if clean_name else name_cand
                                break
                    break

        elif category == "Voter ID":
            # Extract Voter ID (usually 3 letters followed by 7 digits)
            voter_match = re.search(r'\b([A-Z]{3}[0-9]{7})\b', text_upper)
            if voter_match:
                result["id_number"] = voter_match.group(1)
            
            # Name heuristic for Voter ID
            for i, line in enumerate(lines):
                if "ELECTOR'S NAME" in line.upper() or "NAME" in line.upper():
                    # Try to extract the name part after the colon or in the next line
                    if ":" in line:
                        result["name"] = line.split(":")[-1].strip()
                    elif i + 1 < len(lines):
                        result["name"] = lines[i+1].strip()
                    break

        elif category == "Driving License":
            # Extract DL Number
            dl_match = re.search(r'\b([A-Z]{2}[0-9]{2}\s?[0-9]{11})\b', text_upper)
            if dl_match:
                result["id_number"] = dl_match.group(1)
            
            # Name heuristic for DL
            for i, line in enumerate(lines):
                if "NAME" in line.upper():
                    if ":" in line:
                        result["name"] = line.split(":")[-1].strip()
                    elif i + 1 < len(lines):
                        result["name"] = lines[i+1].strip()
                    break

        # Fallback: if no name found yet, pick the first uppercase alphabetic line that looks like a name
        if not result["name"]:
            fallback = find_name_heuristic(lines)
            if fallback:
                result["name"] = fallback

        return result
