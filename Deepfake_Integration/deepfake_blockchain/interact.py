from web3 import Web3
import json, hashlib, os, sys
from datetime import datetime, timedelta

# ---------------- Config ----------------
GANACHE_URL = "http://127.0.0.1:8545"
ABI_PATH = r"C:\Users\SHARANYA\Downloads\Deepfake_Integration\Deepfake_Integration\deepfake_blockchain\contract_abi.json"
CONTRACT_ADDRESS = "0x17924E798E40583a78b6e070c311e23EedDFd81A"
ACCOUNT = "0xFD585bb6f8760ad121920853cE1F498F21E351EE"
PRIVATE_KEY = "0xe40fa7cd4613b68d0beabc4699a3d3e713be132653d277fae14988ef251389cb"
# Initialize Web3
w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
if not w3.is_connected():
    print("ERROR: Cannot connect to Ganache at", GANACHE_URL)
    sys.exit(1)

print("Connected to Ganache:", w3.is_connected())
print("Account balance (ETH):", w3.from_wei(w3.eth.get_balance(ACCOUNT), "ether"))

# Load Contract
try:
    with open(ABI_PATH, "r") as f:
        contract_abi = json.load(f)
    contract = w3.eth.contract(address=CONTRACT_ADDRESS, abi=contract_abi)
    print("✅ Contract loaded successfully")
except Exception as e:
    print(f"❌ Error loading contract: {e}")
    sys.exit(1)

# ================= Utilities =================
def sha256_file(path):
    """Compute SHA256 hash of a file."""
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(4096), b""):
            h.update(chunk)
    return h.hexdigest().lower()

def convert_to_ist(timestamp):
    """Convert UTC timestamp to IST string format."""
    utc_time = datetime.utcfromtimestamp(int(timestamp))
    ist_time = utc_time + timedelta(hours=5, minutes=30)
    return ist_time.strftime("%d-%m-%Y %H:%M:%S")

# ================= Blockchain Functions =================
def get_evidence_from_chain(file_hash: str):
    """Fetch evidence from blockchain for a given file hash."""
    try:
        file_hash = file_hash.lower()
        evidence_data = contract.functions.getEvidence(file_hash).call()
        
        fileHash, modelVersion, prediction, confidence, timestamp, tx_hash = evidence_data
        
        if fileHash and fileHash.strip() != "":
            formatted_ist = convert_to_ist(timestamp)
            return {
                "fileHash": fileHash,
                "prediction": prediction,
                "modelVersion": modelVersion,
                "confidence": confidence,
                "timestamp": formatted_ist,
                "transactionHash": tx_hash
            }
        return None
    except Exception as e:
        if "No evidence found" in str(e) or "Evidence not found" in str(e):
            return None
        print(f"⚠️ Blockchain fetch error: {e}")
        return None

def register_evidence_on_chain(file_hash: str, model_version: str, prediction: str, confidence: int):
    """Register AI evidence on blockchain."""
    try:
        file_hash = file_hash.lower()
        nonce = w3.eth.get_transaction_count(ACCOUNT)
        
        # Build transaction with 4 parameters (as your updated contract expects)
        transaction = contract.functions.registerEvidence(
            file_hash,
            model_version,
            prediction,
            confidence
        )
        
        # Estimate gas
        try:
            gas_estimate = transaction.estimate_gas({'from': ACCOUNT})
            gas_amount = gas_estimate + 10000
        except:
            gas_amount = 300000
        
        # Build transaction with proper gas
        tx = transaction.build_transaction({
            "from": ACCOUNT,
            "nonce": nonce,
            "gas": gas_amount,
            "gasPrice": w3.to_wei("20", "gwei")
        })

        # Sign and send to get the ACTUAL transaction hash
        signed_tx = w3.eth.account.sign_transaction(tx, private_key=PRIVATE_KEY)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash)

        # Get block timestamp
        block = w3.eth.get_block(receipt.blockNumber)
        timestamp = block.timestamp
        
        print(f"✅ Evidence registered. Actual TX: {tx_hash.hex()}")

        return {
            "transactionHash": tx_hash.hex(),  # Return the ACTUAL transaction hash
            "timestamp": timestamp,
            "receipt": receipt
        }
    except Exception as e:
        print(f"❌ Error registering evidence: {e}")
        raise e