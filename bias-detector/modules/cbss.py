def compute_cbss(class_imbalance_score, statistical_parity_score, chi_square_score, cluster_disparity_score):
    """
    Compute the Composite Bias Severity Score (CBSS).
    
    Args:
        class_imbalance_score (float): The class imbalance ratio (majority / minority).
        statistical_parity_score (float): The statistical parity score (0 to 1).
        chi_square_score (float): The chi-square score (0 to 1).
        cluster_disparity_score (float): The cluster disparity score (0 to 1).
        
    Returns:
        tuple: (cbss_score, verdict)
    """
    # 1. Normalize class imbalance score (ratio -> 0 to 1)
    # If ratio is 1 (perfect balance), this becomes 0. As ratio -> infinity, this approaches 1.
    norm_imbalance = (class_imbalance_score - 1.0) / (class_imbalance_score + 1.0)
    
    # 2. Apply equal weights
    w1 = 0.25
    w2 = 0.25
    w3 = 0.25
    w4 = 0.25
    
    # 3. Compute CBSS
    cbss_score = (
        w1 * norm_imbalance + 
        w2 * statistical_parity_score + 
        w3 * chi_square_score + 
        w4 * cluster_disparity_score
    )
    
    # 4. Map CBSS to verdict
    if cbss_score < 0.3:
        verdict = "LOW"
    elif cbss_score < 0.6:
        verdict = "MEDIUM"
    else:
        verdict = "HIGH"
        
    # 5. Print the CBSS score and verdict
    print("\n============================================")
    print("   COMPOSITE BIAS SEVERITY SCORE (CBSS)")
    print("============================================")
    print(f"Normalized Class Imbalance:  {norm_imbalance:.4f}")
    print(f"Statistical Parity Score:    {statistical_parity_score:.4f}")
    print(f"Chi-Square Score:            {chi_square_score:.4f}")
    print(f"Cluster Disparity Score:     {cluster_disparity_score:.4f}")
    print(f"--------------------------------------------")
    print(f"Final CBSS Score:            {cbss_score:.4f}")
    print(f"Verdict:                     {verdict}")
    print("============================================\n")
    
    # 6. Return cbss_score and verdict
    return cbss_score, verdict
