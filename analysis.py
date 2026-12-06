"""Retail Sales Analytics: EDA, monthly trends, category performance and RFM customer segmentation.
Data is synthetic (generated with a fixed seed) so the project is fully reproducible."""
import numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt, seaborn as sns
from pathlib import Path

rng = np.random.default_rng(42)
out = Path(__file__).parent; (out / "charts").mkdir(exist_ok=True)

# ---- 1. Generate dataset ----
n_cust, n_orders = 1200, 15000
cats = {"Electronics": (120, 60), "Clothing": (45, 20), "Home & Kitchen": (60, 30), "Books": (18, 8), "Sports": (55, 25)}
regions = ["North", "South", "East", "West"]
dates = pd.to_datetime("2024-01-01") + pd.to_timedelta(rng.integers(0, 365, n_orders), unit="D")
season = 1 + 0.35 * (dates.month.isin([11, 12])) + 0.1 * (dates.month.isin([6, 7]))
keep = rng.random(n_orders) < season / season.max()
dates = dates[keep]; n = len(dates)
cat = rng.choice(list(cats), n, p=[.2, .3, .2, .15, .15])
price = np.array([max(5, rng.normal(*cats[c])) for c in cat]).round(2)
df = pd.DataFrame({"order_id": np.arange(1, n + 1), "customer_id": rng.integers(1, n_cust + 1, n),
                   "order_date": dates, "category": cat, "region": rng.choice(regions, n),
                   "quantity": rng.integers(1, 5, n), "unit_price": price})
df.loc[rng.choice(n, 60, replace=False), "region"] = np.nan          # inject missing values
df = pd.concat([df, df.sample(40, random_state=1)])                   # inject duplicates
df.to_csv(out / "sales_raw.csv", index=False)

# ---- 2. Clean ----
raw_rows = len(df)
df = df.drop_duplicates("order_id").copy()
df["region"] = df["region"].fillna("Unknown")
df["revenue"] = df.quantity * df.unit_price
df["month"] = df.order_date.dt.to_period("M").dt.to_timestamp()
print(f"Cleaned: {raw_rows} -> {len(df)} rows ({raw_rows-len(df)} duplicates removed, missing regions set to 'Unknown')")

# ---- 3. Analysis ----
total = df.revenue.sum()
monthly = df.groupby("month").revenue.sum()
bycat = df.groupby("category").revenue.sum().sort_values(ascending=False)
byreg = df.groupby("region").revenue.sum().sort_values(ascending=False)
print(f"Total revenue: {total:,.0f} | Orders: {len(df)} | AOV: {df.revenue.mean():.2f}")
print(f"Peak month: {monthly.idxmax():%b %Y} ({monthly.max():,.0f}) | Top category: {bycat.index[0]} ({bycat.iloc[0]/total:.1%} of revenue)")
print(f"Nov+Dec share of annual revenue: {monthly[monthly.index.month.isin([11,12])].sum()/total:.1%}")

# RFM
snap = df.order_date.max() + pd.Timedelta(days=1)
rfm = df.groupby("customer_id").agg(recency=("order_date", lambda x: (snap - x.max()).days),
                                    frequency=("order_id", "count"), monetary=("revenue", "sum"))
rfm["R"] = pd.qcut(rfm.recency, 4, labels=[4, 3, 2, 1]).astype(int)
rfm["F"] = pd.qcut(rfm.frequency.rank(method="first"), 4, labels=[1, 2, 3, 4]).astype(int)
rfm["M"] = pd.qcut(rfm.monetary.rank(method="first"), 4, labels=[1, 2, 3, 4]).astype(int)
rfm["score"] = rfm.R + rfm.F + rfm.M
rfm["segment"] = pd.cut(rfm.score, [0, 5, 8, 12], labels=["At Risk", "Regular", "Champions"])
seg = rfm.groupby("segment", observed=True).agg(customers=("monetary", "size"), revenue=("monetary", "sum"))
seg["rev_share"] = seg.revenue / seg.revenue.sum()
print(seg.round(3)); rfm.to_csv(out / "rfm_segments.csv")
champ = seg.loc["Champions"]
print(f"Champions: {champ.customers/len(rfm):.1%} of customers -> {champ.rev_share:.1%} of revenue")

# ---- 4. Charts ----
sns.set_theme(style="whitegrid")
fig, ax = plt.subplots(figsize=(8, 4)); monthly.plot(marker="o", ax=ax, color="#1a4fa0")
ax.set(title="Monthly Revenue (2024)", xlabel="", ylabel="Revenue"); plt.tight_layout(); plt.savefig(out / "charts/monthly_revenue.png", dpi=150); plt.close()
fig, ax = plt.subplots(figsize=(7, 4)); bycat.plot.barh(ax=ax, color="#1a4fa0"); ax.invert_yaxis()
ax.set(title="Revenue by Category", xlabel="Revenue"); plt.tight_layout(); plt.savefig(out / "charts/revenue_by_category.png", dpi=150); plt.close()
fig, ax = plt.subplots(figsize=(6, 4)); seg.revenue.plot.bar(ax=ax, color=["#c0392b", "#7f8c8d", "#1a4fa0"], rot=0)
ax.set(title="Revenue by RFM Segment", xlabel="", ylabel="Revenue"); plt.tight_layout(); plt.savefig(out / "charts/rfm_segments.png", dpi=150); plt.close()
