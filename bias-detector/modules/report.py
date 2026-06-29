from fpdf import FPDF
import datetime

class BiasReportPDF(FPDF):
    def header(self):
        self.set_font("helvetica", "B", 15)
        self.cell(0, 10, self.title_name, border=False, new_x="LMARGIN", new_y="NEXT", align="C")
        self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font("helvetica", "I", 8)
        self.cell(0, 10, f"Page {self.page_no()}", align="C")

def generate_report(cbss_score, verdict, eda_results, statistical_results, clustering_results, dataset_name):
    """
    Generate a PDF report summarizing the bias detection audit.
    """
    pdf = BiasReportPDF()
    pdf.title_name = f"Bias Audit Report - {dataset_name}"
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)
    
    # --- Section 1: Dataset Overview ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "1. Dataset Overview", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 11)
    
    target_dist = eda_results.get('target_distribution', {})
    total_rows = sum(target_dist.values())
    
    pdf.multi_cell(0, 8, f"Total records analyzed (approx): {total_rows}", new_x="LMARGIN", new_y="NEXT")
    pdf.multi_cell(0, 8, "Target Column Class Distribution:", new_x="LMARGIN", new_y="NEXT")
    for cls, count in target_dist.items():
        pdf.multi_cell(0, 8, f"  - Class '{cls}': {count} instances", new_x="LMARGIN", new_y="NEXT")
        
    imbalance_ratio = eda_results.get('class_imbalance_ratio', 1.0)
    pdf.multi_cell(0, 8, f"Class Imbalance Ratio (Majority / Minority): {imbalance_ratio:.4f}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)
    
    # --- Section 2: Statistical Analysis Results ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "2. Statistical Analysis Results", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 11)
    
    chi_square_scores = statistical_results.get('chi_square_scores', {})
    stat_parity_scores = statistical_results.get('statistical_parity_scores', {})
    
    if not chi_square_scores and not stat_parity_scores:
        pdf.multi_cell(0, 8, "No categorical sensitive attributes were evaluated.", new_x="LMARGIN", new_y="NEXT")
    else:
        all_attrs = set(chi_square_scores.keys()).union(set(stat_parity_scores.keys()))
        for attr in all_attrs:
            pdf.set_font("helvetica", "B", 11)
            pdf.multi_cell(0, 8, f"Attribute: {attr}", new_x="LMARGIN", new_y="NEXT")
            pdf.set_font("helvetica", "", 11)
            
            if attr in chi_square_scores:
                # We stored (1 - p_value) as the score
                p_val = 1.0 - chi_square_scores[attr]
                bias_chi = "Detected (p < 0.05)" if p_val < 0.05 else "Not Detected"
                pdf.multi_cell(0, 8, f"  - Chi-Square p-value: {p_val:.4f} (Bias: {bias_chi})", new_x="LMARGIN", new_y="NEXT")
                
            if attr in stat_parity_scores:
                parity = stat_parity_scores[attr]
                bias_parity = "Detected (diff > 0.1)" if parity > 0.1 else "Not Detected"
                pdf.multi_cell(0, 8, f"  - Statistical Parity Diff: {parity:.4f} (Bias: {bias_parity})", new_x="LMARGIN", new_y="NEXT")
            pdf.ln(2)
            
    pdf.ln(3)
    
    # --- Section 3: Clustering Analysis ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "3. Clustering Analysis (Unsupervised Subgroup Bias)", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 11)
    
    cluster_disparity_score = clustering_results.get('cluster_disparity_score', 0.0)
    sil_score = clustering_results.get('silhouette_score', None)
    
    pdf.multi_cell(0, 8, f"Cluster Disparity Score (Average Absolute Deviation): {cluster_disparity_score:.4f}", new_x="LMARGIN", new_y="NEXT")
    
    if sil_score is not None:
        pdf.multi_cell(0, 8, f"Clustering Quality (Silhouette Score): {sil_score:.4f}", new_x="LMARGIN", new_y="NEXT")
    else:
        pdf.multi_cell(0, 8, f"Clustering Quality (Silhouette Score): Not available (< 2 clusters)", new_x="LMARGIN", new_y="NEXT")
        
    pdf.multi_cell(0, 8, "Note: Detailed cluster breakdowns (e.g., number of clusters found, flagged subgroups) are available in the console execution logs.", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(5)
    
    # --- Section 4: CBSS Score ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "4. Composite Bias Severity Score (CBSS)", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "B", 14)
    
    # Visual indicator colors (RGB)
    if verdict == "LOW":
        pdf.set_text_color(0, 128, 0) # Green
    elif verdict == "MEDIUM":
        pdf.set_text_color(200, 150, 0) # Orange
    else:
        pdf.set_text_color(200, 0, 0) # Red
        
    pdf.cell(0, 10, f"Final Score: {cbss_score:.4f} | Verdict: {verdict}", new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(0, 0, 0) # Reset to black
    pdf.ln(5)
    
    # --- Section 5: Conclusion and Recommendation ---
    pdf.set_font("helvetica", "B", 12)
    pdf.cell(0, 10, "5. Conclusion and Recommendations", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 11)
    
    if verdict == "LOW":
        conclusion = "The dataset shows a low level of bias across the evaluated metrics. No immediate corrective action is strictly necessary, but continuous monitoring is recommended if this data is used for sensitive predictive modeling."
    elif verdict == "MEDIUM":
        conclusion = "The dataset exhibits moderate signs of bias. It is recommended to investigate the specific features flagged in Section 2 (e.g., significant statistical parity differences) and consider mitigation strategies such as re-sampling or debiasing transformations before training models."
    else:
        conclusion = "The dataset demonstrates a high level of bias. Significant disparity is present in the sensitive attributes or discovered sub-clusters. It is highly recommended to perform data remediation (e.g., re-weighting, disparate impact remover) and consult domain experts before using this dataset in automated decision-making systems."
        
    pdf.multi_cell(0, 8, conclusion, new_x="LMARGIN", new_y="NEXT")
    
    # Save the report
    filename = "bias_report.pdf"
    pdf.output(filename)
    print(f"\nReport successfully generated and saved to '{filename}'.")

