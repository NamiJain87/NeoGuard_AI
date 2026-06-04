import os
import json
import joblib
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify, send_from_directory

# ─── App Setup ────────────────────────────────────────────────────────
app = Flask(__name__, static_folder='.', static_url_path='')

# ─── Load ML Models ──────────────────────────────────────────────────
print("Loading NeoGuard AI models...")
try:
    model = joblib.load('neoguard_model.pkl')
    scaler = joblib.load('scaler.pkl')
    print("Model and Scaler loaded successfully.")
except Exception as e:
    print(f"Error loading model or scaler: {e}")
    model = None
    scaler = None

# ─── Feature Order (must match training) ─────────────────────────────
FEATURE_NAMES = [
    'GestationalAge_wks', 'BirthWeight_kg', 'Age_hrs', 'HR', 'RespRate',
    'Temp_C', 'O2Sat', 'Glucose_mmol', 'CRP_mgL', 'WBC_k_uL', 'Platelets_k_uL',
    'Gender', 'DeliveryMode', 'MaternalFever', 'PROM_18hrs'
]


# ─── Routes ──────────────────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')


@app.route('/predict', methods=['POST'])
def predict():
    if model is None or scaler is None:
        return jsonify({'status': 'error', 'message': 'Model not loaded. Please contact administrator.'}), 500

    try:
        data = request.get_json()

        # Assemble features in training order
        patient_dict = {name: float(data[name]) for name in FEATURE_NAMES}
        df_patient = pd.DataFrame([patient_dict], columns=FEATURE_NAMES)

        # Scale and predict
        df_scaled = pd.DataFrame(scaler.transform(df_patient), columns=FEATURE_NAMES)
        prob = float(model.predict_proba(df_scaled)[0][1])
        pred = int(model.predict(df_scaled)[0])
        risk_pct = round(prob * 100, 1)

        # Risk category
        if risk_pct <= 30.0:
            category = 'Low Risk'
        elif risk_pct <= 60.0:
            category = 'Moderate Risk'
        else:
            category = 'Critical Risk'

        return jsonify({
            'status': 'success',
            'prediction': pred,
            'probability': prob,
            'risk_percentage': risk_pct,
            'category': category
        })

    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 400


# ─── Local Development ──────────────────────────────────────────────
if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=False)
