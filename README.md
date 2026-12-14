# Retail Sales Analytics

**Live dashboard:** https://retail-sales-analytics-rosy.vercel.app

Click a category, region, RFM segment, or month. Revenue, average order value, and the table follow that slice. Blank regions and duplicate order ids are removed before the KPIs.

End-to-end sales analysis in Python (pandas, seaborn): data cleaning, monthly trend and seasonality analysis,
category/region performance, and **RFM customer segmentation** (Recency, Frequency, Monetary).

**Data:** synthetic, generated in `analysis.py` with a fixed random seed (reproducible). Duplicates and missing
values are injected on purpose to practise cleaning. No real customer data is used.

## Run
```bash
pip install pandas numpy matplotlib seaborn
python analysis.py
```
Outputs: `sales_raw.csv`, `rfm_segments.csv`, and charts in `charts/`.

## What it covers
- Cleaning: duplicate removal, missing-value handling, derived revenue and month fields
- KPIs: total revenue, orders, average order value, peak month, top category
- Seasonality: Nov/Dec share of annual revenue
- RFM scoring with quartiles and segments (Champions / Regular / At Risk)

## Findings
See the printed output of `analysis.py` (also summarised in the repo description).
