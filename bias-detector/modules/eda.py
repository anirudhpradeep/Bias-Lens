import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

def run_eda(df, target_col, sensitive_cols):
    """
    Perform Exploratory Data Analysis.
    
    Args:
        df (pd.DataFrame): The dataset.
        target_col (str): The name of the target column.
        sensitive_cols (list of str): The names of sensitive columns.
        
    Returns:
        dict: A dictionary containing 'class_imbalance_ratio', 
              'target_distribution', and 'feature_distributions'.
    """
    results = {}
    
    # 1. Target column distribution
    if target_col in df.columns:
        print(f"\n--- Distribution for Target: {target_col} ---")
        target_dist = df[target_col].value_counts()
        print(target_dist.to_string())
        
        # 2. Class imbalance ratio
        if len(target_dist) > 1:
            imbalance_ratio = target_dist.max() / target_dist.min()
        else:
            imbalance_ratio = 1.0
            
        print(f"Class Imbalance Ratio (Majority / Minority): {imbalance_ratio:.4f}\n")
        
        results['target_distribution'] = target_dist.to_dict()
        results['class_imbalance_ratio'] = imbalance_ratio
        
        # 3. Plot target distribution
        plt.figure(figsize=(8, 5))
        sns.countplot(data=df, x=target_col)
        plt.title(f"Distribution of Target Variable: {target_col}")
        plt.tight_layout()
        plt.savefig(f"{target_col}_distribution.png")
        plt.close()
    else:
        print(f"Error: Target column '{target_col}' not found in the dataframe.")
        results['target_distribution'] = {}
        results['class_imbalance_ratio'] = None
        
    # 4. Sensitive columns distributions
    feature_dists = {}
    for col in sensitive_cols:
        if col in df.columns:
            print(f"\n--- Distribution for Sensitive Attribute: {col} ---")
            col_dist = df[col].value_counts()
            print(col_dist.to_string())
            feature_dists[col] = col_dist.to_dict()
            
            # Plot sensitive column distribution
            plt.figure(figsize=(8, 5))
            sns.countplot(data=df, x=col)
            plt.title(f"Distribution of Sensitive Attribute: {col}")
            plt.xticks(rotation=45)
            plt.tight_layout()
            plt.savefig(f"{col}_distribution.png")
            plt.close()
        else:
            print(f"Warning: Sensitive column '{col}' not found in the dataframe.")
            feature_dists[col] = {}
            
    results['feature_distributions'] = feature_dists
    
    return results
