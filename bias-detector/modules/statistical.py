import pandas as pd
import numpy as np
from scipy.stats import chi2_contingency, ks_2samp

def run_statistical_analysis(df, target_col, sensitive_cols):
    """
    Perform statistical bias analysis on the dataset.
    
    Args:
        df (pd.DataFrame): The dataset.
        target_col (str): The name of the target column.
        sensitive_cols (list of str): The names of sensitive columns.
        
    Returns:
        dict: A dictionary containing chi_square_scores, statistical_parity_scores, and ks_scores.
    """
    results = {
        'chi_square_scores': {},
        'statistical_parity_scores': {},
        'ks_scores': {},
        'raw_parity_rates': {}
    }
    
    if target_col not in df.columns:
        print(f"Error: Target column '{target_col}' not found.")
        return results
        
    # Determine the "positive" or "approved" class
    unique_targets = df[target_col].dropna().unique()
    if len(unique_targets) == 2:
        try:
            positive_class = df[target_col].max()
        except TypeError:
            positive_class = unique_targets[0]
    else:
        positive_class = df[target_col].mode()[0]
        
    print(f"\n--- Statistical Analysis ---")
    print(f"Assuming '{positive_class}' is the 'approved'/positive class for analysis.\n")

    for col in sensitive_cols:
        if col not in df.columns:
            continue
            
        is_categorical = df[col].dtype == 'object' or df[col].dtype.name == 'category' or df[col].nunique() < 20
        
        # 1. Chi-square test (for categorical sensitive columns)
        if is_categorical:
            contingency_table = pd.crosstab(df[col], df[target_col])
            chi2, p, dof, expected = chi2_contingency(contingency_table)
            
            bias_detected = p < 0.05
            print(f"Chi-Square Test for '{col}':")
            print(f"  p-value: {p:.4f}")
            print(f"  Bias Detected: {'Yes' if bias_detected else 'No'} (p < 0.05)\n")
            
            # Score normalized between 0 and 1 (1 - p-value, so higher score = stronger evidence of dependence)
            results['chi_square_scores'][col] = float(1.0 - p)
            
        # 2. Statistical Parity Difference (for categorical sensitive columns)
        if is_categorical:
            # Calculate approval rates per group
            rates = df.groupby(col)[target_col].apply(lambda x: (x == positive_class).mean())
            if len(rates) >= 2:
                # Use max rate - min rate as the parity difference across all groups
                max_rate = rates.max()
                min_rate = rates.min()
                stat_parity_diff = max_rate - min_rate
                
                bias_detected = stat_parity_diff > 0.1
                print(f"Statistical Parity Difference for '{col}':")
                print(f"  Max Diff across groups: {stat_parity_diff:.4f}")
                print(f"  Bias Detected: {'Yes' if bias_detected else 'No'} (diff > 0.1)\n")
                
                # Difference is bounded between 0 and 1
                results['statistical_parity_scores'][col] = float(stat_parity_diff)
                results['raw_parity_rates'][col] = rates.to_dict()

    # 3. KS Test for numerical columns
    numerical_cols = df.select_dtypes(include=[np.number]).columns
    for col in numerical_cols:
        if col != target_col:
            approved_group = df[df[target_col] == positive_class][col].dropna()
            rejected_group = df[df[target_col] != positive_class][col].dropna()
            
            if len(approved_group) > 0 and len(rejected_group) > 0:
                ks_stat, p_value = ks_2samp(approved_group, rejected_group)
                
                bias_detected = p_value < 0.05
                print(f"KS Test for numerical column '{col}':")
                print(f"  KS Statistic: {ks_stat:.4f}, p-value: {p_value:.4f}")
                print(f"  Bias Detected: {'Yes' if bias_detected else 'No'} (p < 0.05)\n")
                
                # KS statistic is inherently bounded between 0 and 1
                results['ks_scores'][col] = float(ks_stat)
                
    return results
