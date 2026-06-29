import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import silhouette_score
import hdbscan
import warnings

# Suppress warnings from HDBSCAN/Seaborn if any
warnings.filterwarnings('ignore', category=FutureWarning)

def run_clustering(df, target_col):
    """
    Perform HDBSCAN clustering to detect sub-group biases.
    
    Args:
        df (pd.DataFrame): The dataset.
        target_col (str): The name of the target column.
        
    Returns:
        dict: containing 'cluster_disparity_score' and 'silhouette_score'
    """
    if target_col not in df.columns:
        print(f"Error: Target column '{target_col}' not found.")
        return {'cluster_disparity_score': 0.0, 'silhouette_score': None}
        
    # Determine the "positive" or "approved" class
    unique_targets = df[target_col].dropna().unique()
    if len(unique_targets) == 2:
        try:
            positive_class = df[target_col].max()
        except TypeError:
            positive_class = unique_targets[0]
    else:
        positive_class = df[target_col].mode()[0]
        
    print(f"\n--- Clustering Analysis ---")
    print(f"Assuming '{positive_class}' is the 'approved'/positive class.\n")

    # 1. Drop target column
    features_df = df.drop(columns=[target_col]).copy()
    
    # Label encode categorical columns
    categorical_cols = features_df.select_dtypes(include=['object', 'category']).columns
    le = LabelEncoder()
    for col in categorical_cols:
        features_df[col] = features_df[col].astype(str)
        features_df[col] = le.fit_transform(features_df[col])
        
    # Impute missing values for numericals before scaling/clustering
    numerical_cols = features_df.select_dtypes(include=[np.number]).columns
    for col in numerical_cols:
        if features_df[col].isnull().any():
            features_df[col] = features_df[col].fillna(features_df[col].median())
            
    # 2. Scale numerical features
    scaler = StandardScaler()
    scaled_features = scaler.fit_transform(features_df)
    
    # 3. Fit HDBSCAN
    print("Running HDBSCAN clustering (this may take a moment)...")
    clusterer = hdbscan.HDBSCAN(min_cluster_size=10)
    labels = clusterer.fit_predict(scaled_features)
    
    # Add Silhouette Score computation
    non_noise_indices = labels != -1
    if len(set(labels[non_noise_indices])) > 1:
        sil_score = silhouette_score(scaled_features[non_noise_indices], labels[non_noise_indices])
        print(f"Clustering Quality (Silhouette Score on non-noise points): {sil_score:.4f}\n")
    else:
        sil_score = None
        print("Not enough non-noise clusters to compute silhouette score.\n")
    
    df_analysis = df.copy()
    df_analysis['Cluster'] = labels
    
    # 4 & 5. Compute global and cluster approval rates
    global_approval_rate = (df_analysis[target_col] == positive_class).mean()
    print(f"Global Approval Rate: {global_approval_rate:.4f}\n")
    
    unique_clusters = np.unique(labels)
    cluster_rates = {}
    deviations = []
    
    for cluster in unique_clusters:
        cluster_data = df_analysis[df_analysis['Cluster'] == cluster]
        cluster_approval_rate = (cluster_data[target_col] == positive_class).mean()
        
        cluster_name = f"Cluster {cluster}" if cluster != -1 else "Noise (-1)"
        cluster_rates[cluster_name] = cluster_approval_rate
        
        # 6. Flag clusters deviating > 0.15
        deviation = abs(cluster_approval_rate - global_approval_rate)
        
        # Exclude noise points (-1) from the disparity score calculation
        if cluster != -1:
            deviations.append(deviation)
            
        is_flagged = deviation > 0.15
        
        print(f"{cluster_name} (n={len(cluster_data)}):")
        print(f"  Approval Rate: {cluster_approval_rate:.4f}")
        print(f"  Deviation from Global: {deviation:.4f}")
        print(f"  Flagged (Deviation > 0.15): {'Yes' if is_flagged else 'No'}\n")
        
    # 7. Compute cluster disparity score
    if deviations:
        cluster_disparity_score = float(np.mean(deviations))
    else:
        cluster_disparity_score = 0.0
        
    print(f"Cluster Disparity Score (Avg Absolute Deviation): {cluster_disparity_score:.4f}\n")
    
    # 8. Plot bar chart
    plt.figure(figsize=(10, 6))
    clusters_list = list(cluster_rates.keys())
    rates_list = list(cluster_rates.values())
    
    sns.barplot(x=clusters_list, y=rates_list, palette='viridis')
    plt.axhline(y=global_approval_rate, color='r', linestyle='--', label=f'Global Rate ({global_approval_rate:.4f})')
    plt.title("Approval Rate per Cluster vs Global Rate")
    plt.ylabel("Approval Rate")
    plt.xlabel("Cluster")
    plt.xticks(rotation=45)
    plt.legend()
    plt.tight_layout()
    plt.savefig("cluster_approval_rates.png")
    plt.close()
    
    # 9. Return score and silhouette
    return {
        'cluster_disparity_score': cluster_disparity_score,
        'silhouette_score': sil_score,
        'cluster_rates': cluster_rates,
        'global_approval_rate': float(global_approval_rate)
    }
