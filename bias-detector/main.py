import pandas as pd
import os
import sys

from modules.eda import run_eda
from modules.statistical import run_statistical_analysis
from modules.clustering import run_clustering
from modules.cbss import compute_cbss
from modules.report import generate_report

def main():
    print("Welcome to bias-detector!")
    
    # Accept a CSV file path as input
    csv_path = input("Enter the path to the CSV file: ").strip()
    dataset_name = os.path.basename(csv_path)
    
    if not os.path.isfile(csv_path):
        print(f"Error: File '{csv_path}' not found.")
        sys.exit(1)
        
    try:
        # Load it using pandas
        df = pd.read_csv(csv_path)
    except Exception as e:
        print(f"Error reading CSV file: {e}")
        sys.exit(1)
        
    # Print basic info
    print("\n--- Basic Dataset Information ---")
    print(f"Shape: {df.shape[0]} rows, {df.shape[1]} columns")
    print("\nColumns and Data Types:")
    for col in df.columns:
        print(f" - {col}: {df[col].dtype}")
        
    print("\nNull Counts per Column:")
    null_counts = df.isnull().sum()
    for col, count in null_counts.items():
        if count > 0:
            print(f" - {col}: {count} nulls")
    if null_counts.sum() == 0:
        print(" - No null values found.")
        
    # Ask the user to specify target and sensitive attributes
    print("\n--- Configuration ---")
    target_variable = input("Enter the name of the target variable column: ").strip()
    
    sensitive_input = input("Enter the names of sensitive attributes (comma-separated, e.g., gender,region): ").strip()
    sensitive_attributes = [attr.strip() for attr in sensitive_input.split(',')] if sensitive_input else []
    
    print("\n--- Configuration Summary ---")
    print(f"Target Variable: {target_variable}")
    print(f"Sensitive Attributes: {sensitive_attributes}")
    
    # 2. Call run_eda() and store results
    eda_results = run_eda(df, target_variable, sensitive_attributes)
    class_imbalance_score = eda_results.get('class_imbalance_ratio', 1.0)
    
    # 3. Call run_statistical_analysis() and store results
    statistical_results = run_statistical_analysis(df, target_variable, sensitive_attributes)
    
    # Aggregate statistical scores for CBSS (take the maximum bias across all sensitive attributes)
    chi_square_scores = statistical_results.get('chi_square_scores', {})
    chi_square_score = max(chi_square_scores.values()) if chi_square_scores else 0.0
    
    stat_parity_scores = statistical_results.get('statistical_parity_scores', {})
    statistical_parity_score = max(stat_parity_scores.values()) if stat_parity_scores else 0.0
    
    # 4. Call run_clustering() and store cluster_disparity_score
    clustering_results = run_clustering(df, target_variable)
    cluster_disparity_score = clustering_results.get('cluster_disparity_score', 0.0)
    
    # 5. Call compute_cbss() with all four scores
    cbss_score, verdict = compute_cbss(
        class_imbalance_score=class_imbalance_score,
        statistical_parity_score=statistical_parity_score,
        chi_square_score=chi_square_score,
        cluster_disparity_score=cluster_disparity_score
    )
    
    # 6. Call generate_report() with all results
    generate_report(
        cbss_score=cbss_score,
        verdict=verdict,
        eda_results=eda_results,
        statistical_results=statistical_results,
        clustering_results=clustering_results,
        dataset_name=dataset_name
    )
    
    print("\nBias audit complete. Report saved as bias_report.pdf")

if __name__ == "__main__":
    main()
