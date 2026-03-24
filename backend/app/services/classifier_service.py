import joblib
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB

class ClassificationService:
    def __init__(self, model_path: str = "backend/ml_models/document_classifier.joblib"):
        self.model_path = model_path
        self.model = None
        self.vectorizer = None
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            data = joblib.load(self.model_path)
            self.model = data['model']
            self.vectorizer = data['vectorizer']
        else:
            # Placeholder for testing, in a real scenario we'd train this
            print("Model not found. Please train the model first.")
            pass

    async def classify(self, text: str, filename: str = "") -> dict:
        text_lower = text.lower()
        filename_lower = filename.lower()
        # Remove whitespace for keyword matching subset
        text_compact = "".join(text_lower.split())
        
        import re
        
        # Define patterns
        aadhaar_pattern = r"\d{4}\s\d{4}\s\d{4}"
        pan_regex = r"[A-Z]{5}[0-9]{4}[A-Z]{1}"
        voter_regex = r"[A-Z]{3}[0-9]{7}"
        passport_regex = r"[A-Z][0-9]{7}"
        
        print(f"DEBUG CLASSIFY: filename='{filename}', text_len={len(text)}")
        
        pan_keywords = ["permanentaccountnumber", "incometax", "pancard", "taxdepartment", "permanentaccountnumbercard"]
        if any(kw in text_compact for kw in pan_keywords) or \
           re.search(pan_regex, text.upper()) or \
           "pan" in filename_lower:
            return {"category": "PAN Card", "confidence": 0.95, "model_name": "PAN Rule-V2"}
            
        # 2. Aadhaar Card Detection
        aadhaar_keywords = ["aadhaar", "governmentofindia", "uniqueidentification", "meraadhaar"]
        if any(kw in text_compact for kw in aadhaar_keywords) or \
           re.search(aadhaar_pattern, text) or \
           "aadhar" in filename_lower or "aadhaar" in filename_lower:
            return {"category": "Aadhaar Card", "confidence": 0.95, "model_name": "Aadhaar Rule-V2"}
            
        # 3. Voter ID Detection
        voter_keywords = ["electioncommission", "voterid", "epic", "elector"]
        if any(kw in text_compact for kw in voter_keywords) or \
           re.search(voter_regex, text.upper()) or \
           "voter" in filename_lower or "epic" in filename_lower:
            return {"category": "Voter ID", "confidence": 0.92, "model_name": "Voter Rule-V2"}
            
        # 4. Passport Detection
        passport_keywords = ["republicofindia", "passport", "bharatganrajya"]
        if any(kw in text_compact for kw in passport_keywords) or \
           re.search(passport_regex, text.upper()) or \
           "passport" in filename_lower:
            return {"category": "Passport", "confidence": 0.96, "model_name": "Passport Rule-V2"}
            
        # 5. Driving License
        dl_keywords = ["drivinglicence", "transportdepartment", "dlno", "licence"]
        if any(kw in text_compact for kw in dl_keywords) or \
           "license" in filename_lower or "licence" in filename_lower:
            return {"category": "Driving License", "confidence": 0.94, "model_name": "DL Rule-V2"}

        # 6. Generic Fallbacks for Business Documents
        if not self.model or not self.vectorizer:
            if "invoice" in text_compact or "total" in text_compact or "invoice" in filename_lower:
                return {"category": "Invoice", "confidence": 0.85, "model_name": "Keyword-Rule Fallback"}
            elif "contract" in text_compact or "agreement" in text_compact or "contract" in filename_lower:
                return {"category": "Contract", "confidence": 0.88, "model_name": "Keyword-Rule Fallback"}
            elif "report" in text_compact or "report" in filename_lower:
                return {"category": "Report", "confidence": 0.80, "model_name": "Keyword-Rule Fallback"}
            elif "tender" in text_compact or "bid" in text_compact or "tender" in filename_lower:
                return {"category": "Tender", "confidence": 0.90, "model_name": "Keyword-Rule Fallback"}
            return {"category": "Other", "confidence": 0.5, "model_name": "No-Match Fallback"}
        
        # Prediction logic for trained model
        features = self.vectorizer.transform([text])
        prediction = self.model.predict(features)
        
        try:
            proba = self.model.predict_proba(features)
            confidence = float(max(proba[0]))
        except:
            confidence = 0.98
            
        return {
            "category": prediction[0],
            "confidence": confidence,
            "model_name": "Multinomial NB-v1.0"
        }

    def train(self, texts, labels):
        # Training logic for the prototype
        self.vectorizer = TfidfVectorizer(stop_words='english')
        X = self.vectorizer.fit_transform(texts)
        self.model = MultinomialNB()
        self.model.fit(X, labels)
        
        # Save model
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        joblib.dump({'model': self.model, 'vectorizer': self.vectorizer}, self.model_path)
