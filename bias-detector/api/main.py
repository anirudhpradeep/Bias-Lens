from fastapi import FastAPI, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import os
import shutil
import math

# Import backend modules
from modules.eda import run_eda
from modules.statistical import run_statistical_analysis
from modules.clustering import run_clustering
from modules.cbss import compute_cbss
from modules.report import generate_report

app = FastAPI(title="Bias Detector API")

# Setup CORS for localhost:3000
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class AnalyzeRequest(BaseModel):
    filename: str
    target_col: str
    sensitive_cols: list[str]

# Helper to sanitize nan values for valid JSON parsing
def clean_nans(obj):
    if isinstance(obj, float) and math.isnan(obj):
        return None
    elif isinstance(obj, dict):
        return {k: clean_nans(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [clean_nans(v) for v in obj]
    return obj

@app.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    file_path = os.path.join(UPLOAD_DIR, file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    try:
        df = pd.read_csv(file_path)
    except Exception as e:
        return {"error": f"Could not read CSV: {str(e)}"}
        
    head_data = df.head(5).replace({np.nan: None}).to_dict(orient="records")
        
    return {
        "filename": file.filename,
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "shape": df.shape,
        "head": head_data
    }

@app.post("/analyze")
async def analyze_dataset(request: AnalyzeRequest):
    file_path = os.path.join(UPLOAD_DIR, request.filename)
    if not os.path.exists(file_path):
        return {"error": "File not found. Please upload it first."}
        
    df = pd.read_csv(file_path)
    
    target_variable = request.target_col
    sensitive_attributes = request.sensitive_cols
    
    # 1. EDA
    eda_results = run_eda(df, target_variable, sensitive_attributes)
    class_imbalance_score = eda_results.get('class_imbalance_ratio', 1.0)
    
    # 2. Statistical Analysis
    statistical_results = run_statistical_analysis(df, target_variable, sensitive_attributes)
    
    chi_square_scores = statistical_results.get('chi_square_scores', {})
    chi_square_score = max(chi_square_scores.values()) if chi_square_scores else 0.0
    
    stat_parity_scores = statistical_results.get('statistical_parity_scores', {})
    statistical_parity_score = max(stat_parity_scores.values()) if stat_parity_scores else 0.0
    
    # 3. Clustering Analysis
    clustering_results = run_clustering(df, target_variable)
    cluster_disparity_score = clustering_results.get('cluster_disparity_score', 0.0)
    
    # 4. Compute CBSS
    cbss_score, verdict = compute_cbss(
        class_imbalance_score=class_imbalance_score,
        statistical_parity_score=statistical_parity_score,
        chi_square_score=chi_square_score,
        cluster_disparity_score=cluster_disparity_score
    )
    
    # Generate PDF report
    generate_report(
        cbss_score=cbss_score,
        verdict=verdict,
        eda_results=eda_results,
        statistical_results=statistical_results,
        clustering_results=clustering_results,
        dataset_name=request.filename
    )
    
    response = {
        "eda_results": eda_results,
        "statistical_results": statistical_results,
        "clustering_results": clustering_results,
        "cluster_disparity_score": cluster_disparity_score,
        "cbss_score": cbss_score,
        "verdict": verdict
    }
    
    return clean_nans(response)

@app.get("/report")
async def download_report():
    file_path = "bias_report.pdf"
    if not os.path.exists(file_path):
        return {"error": "Report not found. Run analysis first."}
    return FileResponse(file_path, media_type="application/pdf", filename="bias_report.pdf")
