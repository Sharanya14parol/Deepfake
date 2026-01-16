import os
import io
import torch
import torch.nn as nn
import torchvision.models as models
import torchvision.transforms as transforms
from flask import Flask, request, jsonify, session
from PIL import Image
from flask_cors import CORS
import librosa
import numpy as np
import cv2
import mimetypes
import json
from datetime import datetime, timedelta
import sys
from pymongo import MongoClient
import hashlib
from werkzeug.security import generate_password_hash, check_password_hash
from bson.objectid import ObjectId

# Add the parent directory to Python path to import deepfake_blockchain
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

# ----------------- Blockchain -----------------
try:
    from deepfake_blockchain.interact import register_evidence_on_chain, sha256_file, get_evidence_from_chain
    BLOCKCHAIN_AVAILABLE = True
    print("✅ Blockchain module loaded successfully")
except ImportError as e:
    print(f"❌ Blockchain module not found: {e}")
    print("🔄 Running in simulation mode without blockchain")
    BLOCKCHAIN_AVAILABLE = False
    
    # Fallback functions if blockchain module is not available
    import random
    import string
    
    def sha256_file(file_path):
        """Calculate SHA256 hash of a file"""
        sha256_hash = hashlib.sha256()
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256_hash.update(byte_block)
        return sha256_hash.hexdigest()
    
    def register_evidence_on_chain(file_hash, model_version, prediction, confidence):
        """Simulate blockchain registration"""
        tx_hash = '0x' + ''.join(random.choices(string.hexdigits.lower(), k=64))
        receipt = {
            "transactionHash": tx_hash,
            "timestamp": str(int(datetime.now().timestamp())),
            "status": "success"
        }
        print(f"🔗 Simulated blockchain registration for {file_hash}")
        return receipt
    
    def get_evidence_from_chain(file_hash):
        """Check if evidence already exists"""
        return None

# ================= Device Setup =================
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ================= MongoDB Setup =================
try:
    MONGO_URI = "mongodb://localhost:27017/"
    client = MongoClient(MONGO_URI)
    db = client["deepfake_db"]
    evidence_collection = db["evidences"]
    users_collection = db["users"]
    contact_collection = db["contact_messages"]
    
    # Create indexes
    users_collection.create_index("email", unique=True)
    evidence_collection.create_index("file_hash", unique=True)
    evidence_collection.create_index("user_id")
    evidence_collection.create_index("created_at")
    
    # Test the connection
    client.admin.command('ping')
    print("✅ Connected to MongoDB successfully")
    print(f"📊 Total evidences in DB: {evidence_collection.count_documents({})}")
    print(f"👥 Total users in DB: {users_collection.count_documents({})}")
except Exception as e:
    print(f"❌ MongoDB connection failed: {e}")
    evidence_collection = None
    users_collection = None
    contact_collection = None

# ================= Flask App =================
app = Flask(__name__)
app.secret_key = 'deepfake-detection-secret-key-2024'

# Enhanced session configuration
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=False,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_DOMAIN=None,
    PERMANENT_SESSION_LIFETIME=timedelta(hours=24)
)

# CORS Configuration
CORS(app, 
     supports_credentials=True,
     origins=["http://localhost:3000"],
     methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
     allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
     expose_headers=["Set-Cookie"])

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ================= Authentication Decorator =================
def login_required(f):
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return jsonify({"error": "Authentication required"}), 401
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

# ================= Authentication Routes =================

@app.route("/logout", methods=["POST"])
def logout():
    session.clear()
    response = jsonify({"message": "Logout successful"})
    response.set_cookie('session', '', expires=0)
    return response, 200

@app.route("/check-auth", methods=["GET"])
def check_auth():
    print(f"🔍 Session data: {dict(session)}")
    
    if 'user_id' in session:
        return jsonify({
            "authenticated": True,
            "user_id": session['user_id'],
            "email": session.get('email'),
            "name": session.get('name'),
            "role": session.get('role')
        }), 200
    else:
        return jsonify({"authenticated": False}), 200

# ================= Cache Utilities =================
def convert_to_ist(timestamp):
    """Convert UTC timestamp to IST"""
    try:
        utc_time = datetime.utcfromtimestamp(int(timestamp))
        ist_time = utc_time + timedelta(hours=5, minutes=30)
        return ist_time.strftime("%d-%m-%Y %H:%M:%S")
    except:
        return datetime.now().strftime("%d-%m-%Y %H:%M:%S")

# =========================================================
# 1️⃣ CRNN Audio Model
# =========================================================
class CRNNWithAttention(nn.Module):
    def __init__(self, hidden_size):
        super().__init__()
        self.attn = nn.Linear(hidden_size * 2, 1)

    def forward(self, x):
        attn_weights = torch.softmax(self.attn(x), dim=1)
        context = torch.sum(attn_weights * x, dim=1)
        return context

class CRNN(nn.Module):
    def __init__(self, input_dim=64, hidden_dim=128, num_layers=2, num_classes=1):
        super().__init__()
        self.cnn = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d((2, 2)),

            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d((2, 2))
        )

        self.gru = nn.GRU(
            input_size=(input_dim // 4) * 64,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            batch_first=True,
            bidirectional=True
        )

        self.attention = CRNNWithAttention(hidden_dim)
        self.classifier = nn.Sequential(
            nn.Linear(hidden_dim * 2, 64),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(64, num_classes),
            nn.Sigmoid()
        )

    def forward(self, x):
        x = self.cnn(x)
        x = x.permute(0, 3, 1, 2)
        B, T, C, H = x.shape
        x = x.reshape(B, T, C * H)
        x, _ = self.gru(x)
        x = self.attention(x)
        return self.classifier(x)

# =========================================================
# 2️⃣ DeepFake Image Model
# =========================================================
class DeepFakeDetector(nn.Module):
    def __init__(self):
        super(DeepFakeDetector, self).__init__()
        self.base_model = models.inception_v3(pretrained=False, aux_logits=False)
        num_ftrs = self.base_model.fc.in_features
        self.base_model.fc = nn.Linear(num_ftrs, 2)

    def forward(self, x):
        return self.base_model(x)

# Load image model
try:
    image_model = DeepFakeDetector().to(DEVICE)
    image_model.load_state_dict(torch.load("models/deepfake_detector_finetuned.pth", map_location=DEVICE))
    image_model.eval()
    print("✅ Image model loaded successfully")
except Exception as e:
    print(f"❌ Image model loading failed: {e}")
    image_model = None

image_transform = transforms.Compose([
    transforms.Resize((299, 299)),
    transforms.ToTensor(),
    transforms.Normalize([0.5], [0.5])
])

# =========================================================
# 3️⃣ Signature Model
# =========================================================
try:
    signature_model = models.resnet18(pretrained=False)
    num_ftrs = signature_model.fc.in_features
    signature_model.fc = nn.Sequential(
        nn.Dropout(p=0.5),
        nn.Linear(num_ftrs, 2)
    )

    state_dict = torch.load("models/signature_model.pth", map_location=DEVICE)
    new_state_dict = {}
    for k, v in state_dict.items():
        if k.startswith("model."):
            new_state_dict[k[len("model."):]] = v
        else:
            new_state_dict[k] = v

    signature_model.load_state_dict(new_state_dict)
    signature_model.to(DEVICE)
    signature_model.eval()
    print("✅ Signature model loaded successfully")
except Exception as e:
    print(f"❌ Signature model loading failed: {e}")
    signature_model = None

signature_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406],
                         [0.229, 0.224, 0.225])
])

# =========================================================
# 4️⃣ Audio Model Load
# =========================================================
SR = 16000
N_MELS = 64
FMAX = 8000
MAX_LEN = 400
MODEL_PATH = r"models\final_best_model_real_kannada_hindi_finetuned.pth"

try:
    crnn_model = CRNN(input_dim=64, hidden_dim=128, num_layers=2).to(DEVICE)
    crnn_model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
    crnn_model.eval()
    print("✅ Audio model loaded successfully")
except Exception as e:
    print(f"❌ Audio model loading failed: {e}")
    crnn_model = None

def extract_log_mel(audio_path, sr=SR, n_mels=N_MELS, fmax=FMAX, max_len=MAX_LEN):
    try:
        y, _ = librosa.load(audio_path, sr=sr)
        mel_spec = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=n_mels, fmax=fmax)
        log_mel = librosa.power_to_db(mel_spec)
        if log_mel.shape[1] < max_len:
            pad_width = max_len - log_mel.shape[1]
            log_mel = np.pad(log_mel, ((0, 0), (0, pad_width)), mode='constant')
        else:
            log_mel = log_mel[:, :max_len]
        return log_mel
    except Exception as e:
        print(f"❌ Audio processing error: {e}")
        return None

# =========================================================
# 5️⃣ Video Model Integration
# =========================================================
try:
    video_model_path = os.path.join("models", "best_deepfake_model.pth")
    video_model = models.resnet18(weights=None)
    video_model.fc = nn.Linear(video_model.fc.in_features, 2)
    video_model.load_state_dict(torch.load(video_model_path, map_location=DEVICE))
    video_model.to(DEVICE)
    video_model.eval()
    print("✅ Video model loaded successfully")
except Exception as e:
    print(f"❌ Video model loading failed: {e}")
    video_model = None

video_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225]),
])

def extract_key_frames(video_path, num_frames=12):
    try:
        cap = cv2.VideoCapture(video_path)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        if total_frames == 0:
            cap.release()
            return []
        frame_indices = [int(i * total_frames / num_frames) for i in range(num_frames)]
        frames = []
        for idx in frame_indices:
            cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
            ret, frame = cap.read()
            if ret:
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                image = Image.fromarray(frame_rgb)
                frames.append(video_transform(image))
        cap.release()
        return frames
    except Exception as e:
        print(f"❌ Video frame extraction error: {e}")
        return []

def predict_video(video_path, num_frames=12):
    if video_model is None:
        return "Error: Model not loaded", 0.0
        
    frames = extract_key_frames(video_path, num_frames=num_frames)
    if not frames:
        return "Error", 0.0
    input_batch = torch.stack(frames).to(DEVICE)
    with torch.no_grad():
        outputs = video_model(input_batch)
        probs = torch.nn.functional.softmax(outputs, dim=1)
        fake_scores = probs[:, 1].cpu().numpy()
    avg_fake_score = float(fake_scores.mean())
    confidence = round(avg_fake_score * 100, 2)
    label = "Fake" if confidence > 50 else "Real"
    return label, confidence

# =========================================================
# Prediction Wrappers
# =========================================================
def predict_audio(file_path):
    if crnn_model is None:
        return "Error: Model not loaded", 0.0
        
    log_mel = extract_log_mel(file_path)
    if log_mel is None:
        return "Error processing audio", 0.0
        
    tensor = torch.tensor(log_mel, dtype=torch.float32).unsqueeze(0).unsqueeze(0).to(DEVICE)
    with torch.no_grad():
        output = crnn_model(tensor)
        prob = output.item()
        label = "Fake" if prob >= 0.5 else "Real"
        confidence = round(prob * 100, 2) if prob >= 0.5 else round((1 - prob) * 100, 2)
    return label, confidence

def predict_image(file_path):
    if image_model is None:
        return "Error: Model not loaded", 0.0
        
    try:
        image = Image.open(file_path).convert("RGB")
        tensor = image_transform(image).unsqueeze(0).to(DEVICE)
        with torch.no_grad():
            outputs = image_model(tensor)
            probs = torch.softmax(outputs, dim=1)
            confidence, pred = torch.max(probs, 1)
        labels = ["Fake", "Real"]
        return labels[pred.item()], round(float(confidence.item() * 100), 2)
    except Exception as e:
        print(f"❌ Image prediction error: {e}")
        return "Error", 0.0

def predict_signature(file_path):
    if signature_model is None:
        return "Error: Model not loaded", 0.0
        
    try:
        image = Image.open(file_path).convert("RGB")
        tensor = signature_transform(image).unsqueeze(0).to(DEVICE)
        with torch.no_grad():
            outputs = signature_model(tensor)
            probs = torch.softmax(outputs, dim=1)
            confidence, pred = torch.max(probs, 1)
        labels = ["Forged", "Real"]
        return labels[pred.item()], round(float(confidence.item() * 100), 2)
    except Exception as e:
        print(f"❌ Signature prediction error: {e}")
        return "Error", 0.0

# =========================================================
# 6️⃣ UPDATED: Unified API Route with MongoDB as Primary Storage
# =========================================================
@app.route("/predict", methods=["POST"])
def predict():
    try:
        # 1️⃣ Validate upload
        if "file" not in request.files:
            return jsonify({"error": "No file uploaded"}), 400
        if "type" not in request.form:
            return jsonify({"error": "Please provide type=deepfake or forgery"}), 400

        file = request.files["file"]
        input_type = request.form["type"].lower()
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # 2️⃣ Check if user is logged in
        if 'user_id' not in session:
            return jsonify({"error": "Please login first to upload files"}), 401
        
        # 3️⃣ Save uploaded file
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        file_path = os.path.join(UPLOAD_FOLDER, file.filename)
        file.save(file_path)

        # 4️⃣ Compute SHA256 hash
        file_hash = sha256_file(file_path)
        print(f"🔍 File hash: {file_hash}")

        # 5️⃣ Check MongoDB FIRST (PRIMARY STORAGE - PERSISTENT)
        existing_evidence = None
        if evidence_collection is not None:
            existing_evidence = evidence_collection.find_one({"file_hash": file_hash})
        
        if existing_evidence:
            print("✅ Found in MongoDB! Returning stored result.")
            
            # Convert MongoDB document to response
            os.remove(file_path)
            return jsonify({
                "task": existing_evidence.get("task"),
                "label": existing_evidence.get("prediction"),
                "source": "mongodb_cache",
                "blockchain_tx": existing_evidence.get("transactionHash"),
                "timestamp": existing_evidence.get("timestamp"),
                "model_version": existing_evidence.get("model_version", "v1.0"),
                "file_hash": file_hash,
                "confidence": existing_evidence.get("confidence"),
                "user_id": existing_evidence.get("user_id"),
                "user_name": existing_evidence.get("user_name")
            }), 200

        # 6️⃣ Run fresh AI prediction (only if not found in MongoDB)
        print("🔄 Running fresh AI analysis...")
        
        # ================= DeepFake Detection =================
        if input_type == "deepfake":
            mime_type, _ = mimetypes.guess_type(file_path)
            ext = os.path.splitext(file.filename)[1].lower()

            if mime_type and "video" in mime_type or ext in [".mp4", ".avi", ".mov"]:
                label, confidence = predict_video(file_path)
                task_name = "DeepFake Video Detection"
            elif mime_type and "audio" in mime_type or ext in [".mp3", ".wav"]:
                label, confidence = predict_audio(file_path)
                task_name = "DeepFake Audio Detection"
            elif mime_type and "image" in mime_type or ext in [".jpg", ".jpeg", ".png"]:
                label, confidence = predict_image(file_path)
                task_name = "DeepFake Image Detection"
            else:
                os.remove(file_path)
                return jsonify({"error": "Unsupported file format for DeepFake Detection"}), 400

        # ================= Forgery Detection =================
        elif input_type == "forgery":
            ext = os.path.splitext(file.filename)[1].lower()
            if ext not in [".jpg", ".jpeg", ".png"]:
                os.remove(file_path)
                return jsonify({"error": "Forgery detection only supports image formats"}), 400
            label, confidence = predict_signature(file_path)
            task_name = "Signature Forgery Detection"

        else:
            os.remove(file_path)
            return jsonify({"error": "Invalid type. Must be 'deepfake' or 'forgery'"}), 400

        print(f"🤖 AI Prediction: {label} (Confidence: {confidence}%)")

        # 7️⃣ Try to register on blockchain (optional - not required)
        tx_hash = "blockchain_unavailable"
        timestamp = datetime.now().strftime("%d-%m-%Y %H:%M:%S")
        
        if BLOCKCHAIN_AVAILABLE:
            try:
                confidence_value = int(confidence * 100)
                receipt = register_evidence_on_chain(
                    file_hash=file_hash,
                    model_version="v1.0",
                    prediction=label,
                    confidence=confidence_value
                )
                tx_hash = receipt["transactionHash"]
                timestamp = convert_to_ist(receipt["timestamp"])
                print(f"🔗 Registered on blockchain: {tx_hash}")
            except Exception as bc_error:
                print(f"⚠️ Blockchain registration failed: {bc_error}")
                # Continue anyway - blockchain is optional
        else:
            print("⚠️ Blockchain not available - skipping registration")

        # 8️⃣ ALWAYS save to MongoDB (PRIMARY STORAGE - PERSISTENT)
        user_name = session.get('name') or session.get('email', 'Unknown User')
        if evidence_collection is not None:
            evidence_data = {
                "file_hash": file_hash,
                "model_version": "v1.0",
                "prediction": label,
                "confidence": confidence,
                "timestamp": timestamp,
                "transactionHash": tx_hash,
                "task": task_name,
                "source": "ai_analysis",
                "user_id": session.get('user_id'),
                "user_name": user_name,
                "user_email": session.get('email'),
                "created_at": datetime.now()
            }
            evidence_collection.insert_one(evidence_data)
            print(f"💾 Evidence stored in MongoDB for {file_hash}")
        else:
            print("❌ CRITICAL: MongoDB not available - evidence will be lost!")

        # 9️⃣ Return result
        os.remove(file_path)
        return jsonify({
            "task": task_name,
            "label": label,
            "source": "ai_analysis",
            "blockchain_tx": tx_hash,
            "timestamp": timestamp,
            "model_version": "v1.0",
            "confidence": confidence,
            "file_hash": file_hash,
            "user_id": session.get('user_id'),
            "user_name": user_name
        }), 200

    except Exception as e:
        print(f"❌ Error in /predict: {e}")
        if 'file_path' in locals() and os.path.exists(file_path):
            os.remove(file_path)
        return jsonify({"error": str(e)}), 500

# =========================================================
# UPDATED: Get all evidences with user information
# =========================================================
@app.route("/evidences", methods=["GET"])
def get_all_evidences():
    try:
        if evidence_collection is None:
            return jsonify({"error": "MongoDB not available"}), 500
        
        # Get ALL evidences with user information
        evidences = list(evidence_collection.find({}).sort("created_at", -1))
        
        # Convert ObjectId to string and add user information
        processed_evidences = []
        for evidence in evidences:
            # Convert _id to string
            evidence["_id"] = str(evidence["_id"])
            
            # Add user information if user_id exists
            user_info_added = False
            if evidence.get("user_id") and users_collection is not None:
                try:
                    if evidence["user_id"] == "admin":
                        evidence["user_name"] = "Admin"
                        evidence["user_email"] = "admin@gmail.com"
                        user_info_added = True
                    else:
                        user = users_collection.find_one({"_id": ObjectId(evidence["user_id"])})
                        if user:
                            evidence["user_name"] = user.get("name", "Unknown User")
                            evidence["user_email"] = user.get("email", "unknown@example.com")
                            user_info_added = True
                except Exception as user_error:
                    print(f"❌ Error fetching user info: {user_error}")
            
            # If no user info was found, set defaults
            if not user_info_added:
                evidence["user_name"] = evidence.get("user_name", "Anonymous User")
                evidence["user_email"] = evidence.get("user_email", "Unknown")
            
            processed_evidences.append(evidence)
        
        print(f"📊 Returning {len(processed_evidences)} evidences from MongoDB")
        return jsonify(processed_evidences), 200
    except Exception as e:
        print(f"❌ Error fetching evidences: {e}")
        return jsonify({"error": str(e)}), 500

# =========================================================
# DEBUG Endpoints
# =========================================================
@app.route("/debug/db-status", methods=["GET"])
def debug_db_status():
    """Check MongoDB connection and data"""
    try:
        if evidence_collection is None:
            return jsonify({"status": "mongodb_not_connected"})
        
        count = evidence_collection.count_documents({})
        sample = list(evidence_collection.find({}, {"_id": 0}).limit(3))
        
        return jsonify({
            "status": "connected",
            "total_evidences": count,
            "sample": sample
        })
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)})

@app.route("/debug/reset-evidences", methods=["POST"])
def debug_reset_evidences():
    """DANGER: Clear all evidences (for testing only)"""
    try:
        if evidence_collection is not None:
            count = evidence_collection.count_documents({})
            evidence_collection.delete_many({})
            return jsonify({"message": f"Deleted {count} evidences"}), 200
        else:
            return jsonify({"error": "MongoDB not available"}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/users", methods=["GET"])
def get_all_users():
    """Get all registered users with their activity stats"""
    try:
        users_list = []
        
        # Add admin user
        users_list.append({
            "_id": "admin",
            "name": "Admin",
            "email": "admin@gmail.com",
            "role": "admin",
            "upload_count": 0,
            "created_at": datetime.utcnow().isoformat(),
            "last_activity": datetime.utcnow().isoformat()
        })
        
        # Get users from MongoDB users collection
        if users_collection is not None:
            users = list(users_collection.find({}).sort("created_at", -1))
            print(f"🔍 Found {len(users)} users in database")
            
            for user in users:
                user_id = str(user["_id"])
                user_name = user.get("name", "Unknown")
                user_email = user.get("email", "Unknown")
                
                # Count evidences for this user
                evidence_count = 0
                if evidence_collection is not None:
                    evidence_count = evidence_collection.count_documents({"user_id": user_id})
                
                # Get last activity timestamp
                last_activity = user.get("created_at", datetime.utcnow())
                if evidence_collection is not None:
                    last_evidence = evidence_collection.find_one(
                        {"user_id": user_id}, 
                        sort=[("created_at", -1)]
                    )
                    if last_evidence:
                        last_activity = last_evidence.get("created_at", last_activity)
                
                users_list.append({
                    "_id": user_id,
                    "name": user_name,
                    "email": user_email,
                    "role": "user",
                    "upload_count": evidence_count,
                    "created_at": user.get("created_at", datetime.utcnow()).isoformat(),
                    "last_activity": last_activity.isoformat() if hasattr(last_activity, 'isoformat') else last_activity
                })
        
        print(f"📊 Returning {len(users_list)} users")
        return jsonify(users_list), 200
        
    except Exception as e:
        print(f"❌ Error fetching users: {e}")
        return jsonify({"error": str(e)}), 500
    
@app.route('/api/contact', methods=['POST'])
def save_contact_message():
    data = request.get_json()
    name = data.get('name')
    email = data.get('email')
    message = data.get('message')
    created_at = datetime.utcnow()

    contact_data = {
        "name": name,
        "email": email,
        "message": message,
        "created_at": created_at
    }

    if contact_collection is not None:
        contact_collection.insert_one(contact_data)
        return jsonify({"message": "Message stored successfully"}), 200
    else:
        return jsonify({"error": "Contact storage not available"}), 500

# Test endpoint
@app.route("/test", methods=["GET"])
def test():
    return jsonify({"message": "Server is running!", "timestamp": str(datetime.now())})

# ================= Authentication Routes =================
@app.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400

        name = data.get("name")
        email = data.get("email")
        password = data.get("password")

        if not name or not email or not password:
            return jsonify({"error": "Name, email, and password are required"}), 400

        # Check if user already exists - FIXED: compare with None explicitly
        if users_collection is not None and users_collection.find_one({"email": email}):
            return jsonify({"error": "User already exists"}), 400

        hashed_password = generate_password_hash(password)

        user_data = {
            "name": name,
            "email": email,
            "password": hashed_password,
            "created_at": datetime.now()
        }

        # FIXED: Explicit None comparison
        if users_collection is not None:
            result = users_collection.insert_one(user_data)
            user_id = str(result.inserted_id)
        else:
            user_id = f"demo_{hashlib.md5(email.encode()).hexdigest()[:10]}"

        # Save user info in session
        session["user_id"] = user_id
        session["email"] = email
        session["name"] = name
        session["role"] = "user"
        session.permanent = True

        return jsonify({
            "message": "User registered successfully",
            "user_id": user_id,
            "email": email,
            "name": name,
            "role": "user"
        }), 201

    except Exception as e:
        print(f"Registration error: {str(e)}")  # Added for debugging
        return jsonify({"error": f"Registration failed: {str(e)}"}), 500

@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password required"}), 400

    # Admin check (hardcoded)
    if email == "admin@gmail.com" and password == "admin":
        session["role"] = "admin"
        session["email"] = email
        session["name"] = "Admin"
        session["user_id"] = "admin"
        session.permanent = True
        
        response = jsonify({
            "message": "Admin login successful", 
            "role": "admin",
            "name": "Admin",
            "email": email,
            "user_id": "admin"
        })
        return response, 200

    # Normal user check (MongoDB)
    if users_collection is None:
        return jsonify({"error": "Database not available"}), 500

    user = users_collection.find_one({"email": email})
    if user and check_password_hash(user["password"], password):
        session["role"] = "user"
        session["email"] = email
        session["name"] = user["name"]
        session["user_id"] = str(user["_id"])
        session.permanent = True
        
        response = jsonify({
            "message": "User login successful",
            "role": "user",
            "name": user["name"],
            "email": email,
            "user_id": str(user["_id"])
        })
        return response, 200

    return jsonify({"error": "Invalid credentials"}), 401

# =========================================================
# Run App
# =========================================================
if __name__ == "__main__":
    print("🚀 Starting DeepFake Detection Server...")
    print(f"📁 Upload folder: {UPLOAD_FOLDER}")
    print(f"⚡ Device: {DEVICE}")
    print(f"🔗 Blockchain available: {BLOCKCHAIN_AVAILABLE}")
    print("🔐 Authentication: Enabled")
    print("🌐 CORS: Enabled for http://localhost:3000")
    print("💾 Primary Storage: MongoDB")
    
    # MongoDB status
    if evidence_collection is not None:
        count = evidence_collection.count_documents({})
        print(f"✅ MongoDB: Connected ({count} evidences in database)")
    else:
        print("❌ MongoDB: Not connected - data will not persist!")
    
    app.run(debug=True, host='0.0.0.0', port=5000)