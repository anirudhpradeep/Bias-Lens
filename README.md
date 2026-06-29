# BiasLens - Pre-Model Bias Detection & Fairness Auditing System

BiasLens is a full-stack AI-powered fairness auditing tool that detects bias in financial datasets **before** machine learning models are trained. It helps identify statistical, demographic, and intersectional biases and generates an easy-to-understand fairness report.

---

## Features

- Upload any financial CSV dataset
- Automatic Exploratory Data Analysis (EDA)
- Class imbalance detection
- Statistical fairness testing
  - Chi-Square Test
  - Statistical Parity Difference (SPD)
  - Kolmogorov-Smirnov Test
- HDBSCAN-based intersectional bias detection
- Composite Bias Severity Score (CBSS)
- Interactive dashboard
- Automatic PDF bias audit report generation

---

## Tech Stack

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Python
- FastAPI

### Machine Learning & Data Processing
- Pandas
- NumPy
- SciPy
- Scikit-learn
- HDBSCAN
- Matplotlib

### Report Generation
- FPDF2

---

## Project Structure

```
bias-detector/
│
├── api/
│   └── main.py
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── modules/
│   ├── eda.py
│   ├── statistical.py
│   ├── clustering.py
│   ├── cbss.py
│   └── report.py
│
├── uploads/
│
├── requirements.txt
└── main.py
```

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/bias-detector.git

cd bias-detector
```

---

### 2. Install Backend Dependencies

```bash
pip install -r requirements.txt
```

---

### 3. Install Frontend Dependencies

```bash
cd frontend

npm install
```

---

## Running the Project

### Start Backend

From the project root:

```bash
uvicorn api.main:app --reload
```

Backend runs at

```
http://127.0.0.1:8000
```

Swagger API

```
http://127.0.0.1:8000/docs
```

---

### Start Frontend

Open another terminal

```bash
cd frontend

npm run dev
```

Frontend runs at

```
http://localhost:5173
```

---

## Workflow

1. Upload a financial CSV dataset.
2. Select the target column.
3. Select sensitive attributes.
4. Run the analysis.
5. View:
   - EDA charts
   - Statistical fairness metrics
   - Cluster analysis
   - CBSS score
6. Download the generated PDF report.

---

## Composite Bias Severity Score (CBSS)

The final score is computed using:

```
CBSS =
0.25 × Class Imbalance Score +
0.25 × Statistical Parity Score +
0.25 × Chi-Square Score +
0.25 × Cluster Disparity Score
```

Severity Levels:

| CBSS | Bias Level |
|------|------------|
| < 0.30 | Low |
| 0.30 – 0.60 | Medium |
| ≥ 0.60 | High |

---

## Sample Dataset

The project includes the German Credit Dataset for testing.

```
uploads/
└── german_credit.csv
```

---

## Future Improvements

- Support multiple fairness metrics
- Dataset comparison
- Bias mitigation suggestions
- Explainable AI integration
- Cloud deployment
- Authentication and user management

---

## Authors

- **Anirudh Pradeep**
- **Chetan Swaroop C M**

New Horizon College of Engineering

---

## License

This project is developed for academic and educational purposes.
